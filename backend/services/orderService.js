const Order=require("../models/oders")
const Product=require("../models/products");
const Address=require("../models/Address");
const Cart=require("../models/cart");
const {getProductDiscountPercentage}=require("./discountService");
const mongoose=require("mongoose");
const paymentService=require("./paymentService");
const walletTransaction = require("../models/walletTransaction");
const Wallet=require("../models/wallet")
const walletService=require("./walletService")

async function placeCodOrder(userId,addressId){
    const addressExists=await Address.exists({_id:addressId,userId})

if(!addressExists){
    return null
}

const cart=await Cart.findOne({userId})

if(!cart || cart.items.length===0){
    return null
}

const productId=cart.items.map(item=>item.productId);

const products=await Product.find({_id:productId})
.populate("brandId","name")

const discountPercentage=await getProductDiscountPercentage()

let orderItems=[];
let itemsTotal=0;
let discountAmount=0;

for(const cartItem of cart.items){
    const itemResult=findProduct(products,cartItem,discountPercentage);

    if(!itemResult){
        return null
    }

    orderItems.push(itemResult.orderItem);
    itemsTotal+=itemResult.itemsTotal
    discountAmount+=itemResult.orderItem.discountAmount


    
}

const shippingFee=100;

const estimatedDelivery=new Date();
estimatedDelivery.setDate(estimatedDelivery.getDate()+7);



const order=await Order.create({
    userId,
    addressId,
    items:orderItems,
    itemsTotal,
    discountAmount,
    shippingFee,
    finalTotal:itemsTotal-discountAmount+shippingFee,
    paymentMethod:"COD",
    paymentStatus:"pending",
    estimatedDelivery
})

await Cart.deleteOne({_id:cart._id})

return order


}

function findProduct(products,cartItem,discountPercentage){
    const existingProduct=products.find(product=>product._id.equals(cartItem.productId))

    if(!existingProduct || !existingProduct.isListed){
        return null
    }

    const variant=existingProduct.variants.find(variant=>variant.variantSku===cartItem.variantSku)

    if(!variant){
        return null
    }

    if(variant.stock < cartItem.quantity){
        return null
    }

    const originalPrice=variant.price

    const variantLabel=[
        variant.grade ? `grade ${variant.grade}` : null,
        variant.weight ? `weight ${variant.weight}` : null,
        variant.size ? `size ${variant.size}` : null,
        variant.color ? `color ${variant.color}` : null,
        variant.type ? `Type ${variant.type}` : null
    ].filter(Boolean).join(" . ")

    const price=Math.round(originalPrice-(originalPrice*discountPercentage/100))

    const discountAmount=(originalPrice-price)*cartItem.quantity;

    const orderItem={
        productId:existingProduct._id,
        productName:existingProduct.name,
        brand:existingProduct.brandId?existingProduct.brandId.name:"",
        variantSku:cartItem.variantSku,
        image:existingProduct.images[0] || "",
        variantLabel,
        quantity:cartItem.quantity,
        originalPrice,
        price,
        discountAmount
    }

    return {
        orderItem,
        itemsTotal:originalPrice*cartItem.quantity
    }

}

async function getMyOrder(userId,page,limit,status,search){
    const filter={userId};

    if(status === "placed"){
        filter.status="order placed"
    }else if(status === "shipped"){
        filter.status="shipped"
    }else if(status=== "delivered"){
        filter.status="delivered"
    }else if(status === "cancelled"){
        filter.status="cancelled"
    }else if(status === "partially cancelled"){
        filter.status = "partially cancelled"
    }else if(status === "failed"){
        filter.paymentStatus="failed"
    }else if(status === "returned"){
        filter.status="returned"
    }


if(search){
    const searchConditions=[];

    if(/^[a-fA-F0-9]{24}$/.test(search)){
        searchConditions.push({_id:new mongoose.Types.ObjectId(search)})
    }

    searchConditions.push({"items.productName":{$regex:search,$options:"i"}})

    filter.$or=searchConditions;

}

const skip = (page-1)*limit;

const orders= await Order.find(filter)
.sort({createdAt:-1})
.skip(skip)
.limit(limit)
            .select(
                "_id items status paymentMethod paymentStatus itemsTotal discountAmount shippingFee finalTotal estimatedDelivery deliveredAt cancelledAt paymentFailedAt returnedAt createdAt"
            )
.lean();

const totalOrders=await Order.countDocuments(filter);

return {
    orders,
    pagination:{
        currentPage:page,
        limit,
        totalOrders,
        totalPages:Math.ceil(totalOrders/limit)
    }
}


}

async function getOrderDetails(userId,orderId){
    if(!mongoose.Types.ObjectId.isValid(orderId)){
        return null
    }

    const order=await Order.findOne({
        _id:new mongoose.Types.ObjectId(orderId),userId
    }).populate({
        path:"addressId",
        select:"fullName phone addressLine1 addressLine2 city state pincode landmark addressType"
    })
    .lean()

    if(!order){
        return null
    }

    let refundType=null

    if(order.returnStatus === "completed"){
        refundType="Refund-Return"
    }else if(order.status === "cancelled"){
        refundType="Refund-Cancel"
    }

    if(refundType){
        const wallet= await Wallet.findOne({userId})
        .select("_id")
        .lean()

        if(wallet){
            const transaction =await walletTransaction.findOne({
                walletId:wallet._id,
                orderId:order._id,
                type:refundType
            })
            .select("transactionId amount createdAt")
            .lean()

            if(transaction){
                order.refund={
                    method:"CRICKZONE Wallet",
                    transactionId:transaction.transactionId,
                    amount:transaction.amount,
                    refundedAt:transaction.createdAt
                }
            }
        }
    }

    return order


}

async function cancelOrder(userId, orderId){
    if(!mongoose.Types.ObjectId.isValid(orderId)){
        return null
    }

    const order=await Order.findOne({
        _id:orderId,
        userId
    })

    if(!order){
        return null
    }

    if(order.status !== "order placed"){
        return null
    }

    if(order.paymentMethod === "COD"){
        return Order.findOneAndUpdate(
            {
                _id:order._id,
                userId,
                paymentMethod:"COD",
                status:"order placed"
            },
            {
                $set:{
                    status:"cancelled",
                    cancelledAt:new Date()
                }
            },
            {
                new:true,
                runValidators:true
            }
        ).populate({
            path:"addressId",
            select:"fullName phone addressLine1 addressLine2 city state pincode landmark addressType"
        })
    }

    const razorpayOrder=await paymentService.fetchRazorpayOrder(order.razorpayOrderId);

    let updatedOrder=null

    if(order.paymentMethod === "Razorpay" && order.paymentStatus === "paid" && razorpayOrder.status === "paid"){
      updatedOrder=await Order.findOneAndUpdate(
            {
                _id:order._id,
                userId,
                paymentMethod:"Razorpay",
                status:"order placed",
                paymentStatus:order.paymentStatus
            },
            {
                $set:{
                    status:"cancelled",
                    cancelledAt:new Date()
                }
            },
            {
                new:true,
                runValidators:true
            }
        )
    }else{
        return null
    }

    if(!updatedOrder){
        return null
    }
        await walletService.cancellationRefund(userId,order)
    
    return Order.findById(updatedOrder._id).populate({
        path:"addressId",
        select:"fullName phone addressLine1 addressLine2 city state pincode landmark addressType"
    })
}


async function createRazorpayOrder(userId,addressId){
    if(!mongoose.Types.ObjectId.isValid(addressId)){
        return null
    }

    const addressExisits=await Address.exists({_id:addressId,userId});

    if(!addressExisits){
        return null
    }

    const cart=await Cart.findOne({userId});

    if(!cart || cart.items.length===0){
        return null
    }

    const productId=cart.items.map(item=>item.productId);

    const product=await Product.find({_id:productId})
    .populate("brandId","name")

    const discountPercentage=await getProductDiscountPercentage();

    const orderItems=[];
    let itemsTotal=0;
    let discountAmount=0;

    for(const cartItem of cart.items){
        const itemResult=findProduct(product,cartItem,discountPercentage)

        if(!itemResult){
            return null
        }

        orderItems.push(itemResult.orderItem);
        itemsTotal+=itemResult.itemsTotal;
        discountAmount+=itemResult.orderItem.discountAmount;
    }

    const shippingFee=100;

    const estimatedDelivery=new Date();
    estimatedDelivery.setDate(estimatedDelivery.getDate()+7);

    const finalTotal=itemsTotal-discountAmount+shippingFee

    const order=await Order.create({
        userId,
        addressId,
        items:orderItems,
        itemsTotal,
        discountAmount,
        shippingFee,
        finalTotal,
        paymentMethod:"Razorpay",
        paymentStatus:"pending",
        estimatedDelivery
    })

    const razorpayOrder=await paymentService.createRazorpayOrder(finalTotal,order._id.toString());

    if(!razorpayOrder.id || !razorpayOrder){
        await Order.updateOne(
            {_id:order._id,paymentStatus:"pending"},
            {$set:{paymentStatus:"failed",
                paymentFailedAt:new Date(),
                paymentFailureReason:"Unable to create Razorpay order"
            }}
        )
        return null
    }

    order.razorpayOrderId=razorpayOrder.id;
    await order.save();

    return {order,razorpayOrder}

}

async function verifyRazorpayPayment(userId,razorpayOrderId,razorpayPaymentId,razorpaySignature){
    const order=await Order.findOne({userId,razorpayOrderId,paymentMethod:"Razorpay"})

    if(!order){
        return null
    }

    if(order.paymentStatus === "paid"){
        return order.razorpayPaymentId === razorpayPaymentId ? order : null
    }

    if(order.paymentStatus !=="pending"){
        return null
    }

    const signatureValid=paymentService.verifyPaymentSignature(order.razorpayOrderId,razorpayPaymentId,razorpaySignature)

    if(!signatureValid){
        return null
    }

    const paymentVerifiy=await paymentService.verifyPayment(razorpayPaymentId,order.razorpayOrderId,order.finalTotal);

    if(!paymentVerifiy){
        return null
    }

    const updatedOrder=await Order.findOneAndUpdate(
        {
            _id:order._id,
            userId,
            paymentStatus:"pending",
            razorpayOrderId
        },
        {
            $set:{
                paymentStatus:"paid",
                razorpayPaymentId,
                paymentFailedAt:null,
                paymentFailureReason:""
            }
        },
        {
            new:true,
            runValidators:true
        }
    )

    if(!updatedOrder){
        return null
    }

    await Cart.deleteOne({userId})

    return updatedOrder

}

async function razorpayPaymentFailure(userId,orderId,paymentId){
    if(!mongoose.Types.ObjectId.isValid(orderId)){
        return null
    }

    const order=await Order.findOne({
        _id:orderId,
        userId,
        paymentMethod:"Razorpay"
    })

    if(!order || !order.razorpayOrderId){
        return null
    }

    const payment=await paymentService.fetchRazorpayPayment(paymentId)

    if(payment.order_id !== order.razorpayOrderId || payment.status!=="failed"){
        return null
    }

    return Order.findOneAndUpdate(
        {
            _id:order._id,
            userId,
            paymentStatus:"pending"
        },
        {
            $set:{
                paymentStatus:"failed",
                paymentFailedAt:new Date(),
                paymentFailureReason:payment.error_description || payment.error_reason
            }
        },
        {
            new:true,
            runValidators:true
        }
    )
}

async function retryRazorpayOrder(userId,orderId){
    if(!mongoose.Types.ObjectId.isValid(orderId)){
        return null
    }

    const order=await Order.findOne({
        _id:orderId,
        userId,
        paymentMethod:"Razorpay",
        paymentStatus:{$in:["pending","failed"]}
    })

    if(!order || !order.razorpayOrderId){
        return null
    }

    const razorpayorder=await paymentService.fetchRazorpayOrder(order.razorpayOrderId);

    if(!razorpayorder || razorpayorder.status === "paid"){
        return null
    }

    const updatedOrder=await Order.findOneAndUpdate(
        {
            _id:order._id,
            userId,
            paymentMethod:"Razorpay",
            paymentStatus:{$in:["pending","failed"]}
        },
        {
            $set:{
                paymentStatus:"pending",
                paymentFailedAt:null,
                paymentFailureReason:""
            }
        },
        {
            new:true,
            runValidators:true
        }
    )

    if(!updatedOrder){
        return null
    }

    return{updatedOrder,razorpayorder}
}

async function requestOrderReturn(userId,orderId,returnReason){
    if(!mongoose.Types.ObjectId.isValid(orderId)){
        return null
    }

    const allowedReason=[
        "Damaged product",
        "Wrong product received",
        "Quality issue",
        "Other"
    ]

    if(!allowedReason.includes(returnReason)){
        return null
    }

    const order=await Order.findOne({_id:orderId,userId})

    if(!order){
        return null
    }

    if(order.returnStatus !==null){
        return null
    }

    if(order.status !=="delivered"){
        return null
    }

    const updatedOrder=await Order.findOneAndUpdate(
        {
            _id:orderId,
            userId,
            status:"delivered",
            returnStatus:null,
            paymentStatus:"paid"
        },
        {
            $set:{
                returnStatus:"requested",
                returnReason:returnReason,
                returnRequestedAt:new Date()
            }
        },
        {
            new:true,
            runValidators:true
        }
    )

    if(!updatedOrder){
        return null
    }

    return updatedOrder
}

async function getInvoiceOrder(userId,orderId){
    if(!mongoose.Types.ObjectId.isValid(orderId)){
        return null
    }

    const order=await Order.findOne({
        _id:orderId,userId,
        status:"delivered",
        paymentStatus:"paid"
    })
    .populate({
        path:"addressId",
        select: "fullName phone addressLine1 addressLine2 city state pincode landmark"
    })
    .lean()

    return order
}



module.exports={placeCodOrder,getMyOrder,getOrderDetails,cancelOrder,createRazorpayOrder,verifyRazorpayPayment,razorpayPaymentFailure,retryRazorpayOrder,requestOrderReturn,getInvoiceOrder}



