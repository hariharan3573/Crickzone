const HTTP_STATUS = require("../constants/httpStatus");
const orderService=require("../services/orderService");
const RESPONSE_MESSAGES = require("../constants/responseMessages");
const pdf=require("pdfkit")


async function placeCodOrder(req,res,next){
    try{
        const {userId}=req.session
        const {addressId}=req.body;

        if(!addressId){
            return res.status(HTTP_STATUS.BAD_REQUEST).json({
                success:false,
                message:RESPONSE_MESSAGES.ADDRESS_REQUIRED
            })
        }
        const order=await orderService.placeCodOrder(userId,addressId);

        if(!order){
            return res.status(HTTP_STATUS.BAD_REQUEST).json({
                success:false,
                message:RESPONSE_MESSAGES.INVALID_ORDER
            })
        }

        res.status(HTTP_STATUS.CREATED).json({
            success:true,
            message:RESPONSE_MESSAGES.ORDER_PLACED,
            order
        })
    }catch(error){
        next(error)
    }
}

async function getMyOrder(req,res,next){
    try{
        const userId=req.session.userId;

        const page=Number(req.query.page || 1);
        const limit=Number(req.query.limit || 3);
        const status=String(req.query.status || "all").toLowerCase();
        const search=String(req.query.search || "").trim();

        const allowedStatus=[
            "all",
            "placed",
            "shipped",
            "delivered",
            "cancelled",
            "failed",
            "returned",
        ]

        if(!Number.isInteger(page) || page < 1 || !Number.isInteger(limit) || limit < 1 || limit >20){
            return res.status(HTTP_STATUS.BAD_REQUEST).json({
                success:false,
                message:RESPONSE_MESSAGES.INVALID_PAGE_NUMBER
            })
        }

        if( !allowedStatus.includes(status)){
            return res.status(HTTP_STATUS.BAD_REQUEST).json({
                success:false,
                message:RESPONSE_MESSAGES.INVALID_STATUS
            })
        }

        const result =await orderService.getMyOrder(userId,page,limit,status,search);

        return res.status(HTTP_STATUS.OK).json({
            success:true,
            data:result.orders,
            pagination:result.pagination
        })

    }catch(error){
        return next(error)
    }
}

async function getOrderDetails(req,res,next){
    try{
        const userId=req.session.userId;

        const order=await orderService.getOrderDetails(userId,req.params.orderId);

        if(!order){
            return res.status(HTTP_STATUS.BAD_REQUEST).json({
                success:false,
                message:RESPONSE_MESSAGES.ORDER_NOT_FOUND
            })
        }

        return res.status(HTTP_STATUS.OK).json({
            success:true,
            data:order
        })
    }catch(error){
        return next(error)
    }

}

async function cancelOrder(req,res,next){
    try{
        const userId=req.session.userId
        const orderId=req.params.orderId;

        const {itemId,quantity}=req.body || {}

        let result

        if(itemId && quantity){

            result= await orderService.specificOrderCancel(userId,orderId,itemId,quantity)
        }else {
            result=await orderService.cancelOrder(userId,orderId);
        }

        if(!result){
            return res.status(HTTP_STATUS.BAD_REQUEST).json({
                success:false,
                message:RESPONSE_MESSAGES.ORDER_NOT_FOUND
            })
        }

        return res.status(HTTP_STATUS.OK).json({success:true,message:RESPONSE_MESSAGES.ORDER_CANCEL,data:result})
    }catch(error){
        return next(error)
    }

    
}

async function requestOrderReturn(req,res,next){
    try{
        const userId=req.session.userId;
        const orderId=req.params.orderId
        const {returnReason}=req.body

        const updatedOrder=await orderService.requestOrderReturn(userId,orderId,returnReason.trim())

        if(!updatedOrder){
            return res.status(HTTP_STATUS.BAD_REQUEST).json({
                success:false,
                message:RESPONSE_MESSAGES.FAILED_RETURN
            })
        }

        return res.status(HTTP_STATUS.OK).json({
            success:true,
            message:RESPONSE_MESSAGES.RETURN_SUCCESSFULLY,
            data:updatedOrder
        })
    }catch(error){
        return next(error)
    }
}

async function getInvoiceOrder(req,res,next){
    try{
        const userId=req.session.userId
        const orderId=req.params.orderId

        const order=await orderService.getInvoiceOrder(userId,orderId)

        if(!order){
            return res.status(HTTP_STATUS.BAD_REQUEST).json({
                success:false,
                message:RESPONSE_MESSAGES.ORDER_NOT_FOUND
            })
        }

        const doc=new pdf({size:"A4",margin:50})

        res.setHeader("Content-Type","application/pdf");
        res.setHeader("Content-Disposition",`attachment;filename="crickzone-invoice-${order._id}.pdf"`)

        doc.pipe(res)

        doc.fontSize(20).text("CRICKZONE",{align:"center"})
        doc.moveDown()
        doc.fontSize(16).text("ORDER INVOICE",{align:"center"})
        doc.moveDown();

        doc.fontSize(10)
        doc.text(`order ID:${order._id}`);
        doc.text(`order Date:${new Date(order.createdAt).toLocaleDateString()}`)
        doc.text(`payment method:${order.paymentMethod}`)
        doc.text(`payment Status:${order.paymentStatus}`)
        doc.moveDown();
        
        const address=order.addressId
        doc.fontSize(12).text("DELIVERY ADDRESS")
        doc.fontSize(10)
        doc.text(address.fullName)
        doc.text(address.phone)
        doc.text(address.addressLine1)
        doc.text(address.addressLine2)
        doc.text(`${address.city},${address.state}-${address.pincode}`)
        doc.moveDown()

        doc.fontSize(12).text("ORDER ITEMS");
        doc.fontSize(10)

        for(const item of order.items){
            doc.text(`product:${item.productName}`)
            doc.text(`variant:${item.variantLabel}`)
            doc.text(`Quantity:${item.quantity}`)
            doc.text(`price:Rs.${item.price}`);
            doc.moveDown()
        }

        doc.fontSize(12).text("ORDER SUMMARY")
        doc.fontSize(10);
        doc.text(`Items Total:Rs.${order.itemsTotal}`)
        doc.text(`Discount Fee:Rs.${order.discountAmount}`)
        doc.text(`Shipping Fee:Rs.${order.shippingFee}`)
        doc.fontSize(14).text(`Final Total:Rs.${order.finalTotal}`);

        doc.end()

    }catch(error){
        return next(error)
    }
}


module.exports={placeCodOrder,getMyOrder,getOrderDetails,cancelOrder,requestOrderReturn,getInvoiceOrder};