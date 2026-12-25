const Order=require("../models/oders")
const mongoose=require("mongoose")
const Wallet = require("../models/wallet");
const walletTransaction = require("../models/walletTransaction");
const {inventory}=require("./orderService")

async function adminGetOrders(page,limit,orderStatus,paymentMethod,paymentStatus,returnStatus,search,sortBy){
    const filter={};

    if(orderStatus !=="all"){
        filter.status=orderStatus
    }

    if(paymentMethod !== "all"){
        filter.paymentMethod=paymentMethod
    }

    if(paymentStatus !== "all"){
        filter.paymentStatus=paymentStatus
    }

    if(returnStatus !="all"){
        filter.returnStatus=returnStatus
    }

    if(search){
        const searchCondition=[];

        if(/^[a-fA-F0-9]{24}$/.test(search)){
            searchCondition.push({_id:new mongoose.Types.ObjectId(search)})
        }

        searchCondition.push({"items.productName":{$regex:search,$options:"i"}})

        filter.$or=searchCondition
    }

    const skip=(page-1)*limit;

    const [orders,totalOrders]=await Promise.all([
        Order.find(filter)
        .populate("userId", "name email")
        .select("_id userId items status paymentMethod paymentStatus returnStatus finalTotal createdAt")
        .sort(getSortStage(sortBy))
        .skip(skip)
        .limit(limit)
        .lean(),
        Order.countDocuments(filter)
    ])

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

function getSortStage(sortBy){
    if(sortBy === "newestOrder"){
        return {createdAt:-1}
    }else if(sortBy ==="oldestOrder"){
        return {createdAt:1}
    }else if(sortBy === "lowPurchase"){
        return {finalTotal:1}
    }else if(sortBy === "highPurchase"){
        return {finalTotal:-1}
    }
}

async function adminGetOrderDetails(orderId){
    if(!mongoose.Types.ObjectId.isValid(orderId)){
        return null
    }

    return Order.findById(orderId)
    .populate("userId","name email")
    .populate({
        path:"addressId",
        select:"fullName phone addressLine1 addressLine2 city state pincode landmark addressType"
    })
}

async function adminUpdateOrderStatus(orderId,updateStatus){
    if(!mongoose.Types.ObjectId.isValid(orderId)){
        return null
    }

    const allowedTransitions={
        "order placed":"shipped",
        "shipped":"out for delivery",
        "out for delivery":"delivered"
    }

    if(!Object.values(allowedTransitions).includes(updateStatus)){
        return null
    }

    const order=await Order.findById(orderId)

    if(!order){
        return null
    }

if (order.paymentStatus === "failed") {
    return null;
}

    if(order.status === "delivered" || order.status === "returned"){
        return null
    }

    if(allowedTransitions[order.status] !== updateStatus){
        return null
    }

    const updateFields={status:updateStatus}

    if(updateStatus === "delivered"){
        updateFields.deliveredAt=new Date()
    }

    if(order.paymentMethod === "COD" || updateFields === "delivered"){
        updateFields.paymentStatus="paid"
    }

    const result=await Order.findOneAndUpdate(
        {
            _id:orderId,
            status:order.status,
            returnStatus:order.returnStatus
        },
        {
            $set:updateFields
        },
        {
            new:true,runValidators:true
        }
    )

    if(!result){
        return null
    }

    return result
}

async function adminUpdateReturnStatus(orderId,returnStatus){
    if(!mongoose.Types.ObjectId.isValid(orderId)){
        return null
    }

    if(!["approved","rejected"].includes(returnStatus)){
        return null
    }

    const order= await Order.findOne({
        _id:orderId,
        status:"delivered",
        paymentStatus:"paid",
        returnStatus:"requested"
    })

    if(!order){
        return null
    }

    if(returnStatus === "rejected"){
        return await Order.findOneAndUpdate(
        {
            _id:orderId,
            status:"delivered",
            paymentStatus:"paid",
            returnStatus:"requested"
        },
        {
            $set:{returnStatus:"rejected"},
        },
        {
                new:true,
                runValidators:true
        }
    )
    }

        const approvedOrder= await Order.findOneAndUpdate(
        {
            _id:orderId,
            status:"delivered",
            paymentStatus:"paid",
            returnStatus:"requested"
        },
        {
            $set:{
                returnStatus:"approved"
            }
        },
        {
            new:true,
            runValidators:true
        }
    )

    if(!approvedOrder){
        return null
    }

    let refundAmound=0;

    for(const item of approvedOrder.items){
        if(item.itemStatus === "Cancelled"){
            continue
        }

        const remainingQuantity=item.quantity-(item.cancelledQuantity || 0)

        refundAmound+=item.price*remainingQuantity
    }

    if(refundAmound<=0){
        return null
    }

    const transactionId=`RETURN_${approvedOrder._id}`

    const existingTransaction=await walletTransaction.findOne({transactionId})

    if(existingTransaction){
        return null
    }

    const wallet=await Wallet.findOneAndUpdate(
        {userId:order.userId},
        {
            $setOnInsert:{
                userId:order.userId,
                walletBalance:0
            }
        },
        {
            new:true,
            upsert:true,
            runValidators:true
        }
    )

    const balanceBefore=wallet.walletBalance
    const balanceAfter=balanceBefore+refundAmound

    await walletTransaction.create({
        walletId:wallet._id,
        transactionId,
        type:"Refund-Return",
        description:"order return refund",
        amount:refundAmound,
        balanceBefore,
        balanceAfter,
        orderId:order._id
    })

    const walletUpdate=await Wallet.updateOne(
        {_id:wallet._id},
        {$inc:{walletBalance:refundAmound}}
    )

    if(walletUpdate.matchedCount !==1){
        return null
    }

    const completedorder=await Order.findOneAndUpdate(
        {
            _id:order._id,
            returnStatus:"approved"
        },
        {
            $set:{
                status:"returned",
                returnStatus:"completed",
                returnedAt:new Date()
            }
        },
        {
            new:true
        }
    )

    if(!completedorder){
        return null
    }

for (const item of completedorder.items) {
    if(item.itemStatus === "Cancelled"){
        continue
    }

    const remainingQuantity=item.quantity-(item.cancelledQuantity || 0)

    await inventory(item.productId,item.variantSku,remainingQuantity,"restore")
}

    return{completedorder,refundAmound,transactionId}


}

module.exports={adminGetOrders,adminGetOrderDetails,adminUpdateOrderStatus,adminUpdateReturnStatus}

