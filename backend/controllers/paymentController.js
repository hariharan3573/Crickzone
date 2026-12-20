const HTTP_STATUS = require("../constants/httpStatus");
const RESPONSE_MESSAGES = require("../constants/responseMessages");
const orderService=require("../services/orderService");


async function createOrder(req,res,next){
    try{
        const userId=req.session.userId;
        const{addressId}=req.body

        const result=await orderService.createRazorpayOrder(userId,addressId);

        if(!result){
            return res.status(HTTP_STATUS.BAD_REQUEST).json({
                success:false,
                message:RESPONSE_MESSAGES.INVALID_ORDER
            })
        }

        return res.status(HTTP_STATUS.CREATED).json({
            success:true,
            message:RESPONSE_MESSAGES.ORDER_PLACED_RAZORPAY,
            data:{
                order:result.order,
                razorpayOrder:result.razorpayOrder,
                keyId:process.env.RAZORPAY_KEY_ID
            }
        })
    }catch(error){
        return next(error)
}

}

async function verifyPayment(req,res,next){
    try{
        const userId=req.session.userId;

        const {
            razorpayOrder,
            razorpayPayment,
            razorpaySignature
        }=req.body;

        if(typeof razorpayOrder !=="string" || typeof razorpayPayment !=="string" || typeof razorpaySignature !== "string"){
            return res.status(HTTP_STATUS.BAD_REQUEST).json({
                success:false,
                message:RESPONSE_MESSAGES.INVALID_PAYMENT_METHOD
            })
        }

        const order=await orderService.verifyRazorpayPayment(
            userId,
            razorpayOrder,
            razorpayPayment,
            razorpaySignature
        )

        if(!order){
            return res.status(HTTP_STATUS.BAD_REQUEST).json({
                success:false,
                message:RESPONSE_MESSAGES.PAYMENT_VERIFICATION_FAILED
            })
        }

        return res.status(HTTP_STATUS.OK).json({
            success:true,
            message:RESPONSE_MESSAGES.PAYMENT_VERIFIED,
            data:order
        })
    }catch(error){
        return next(error)
    }
}

async function paymentFailure(req,res,next){
    try{
        const userId=req.session.userId
        const {orderId,paymentId}=req.body;

        if(typeof orderId !=="string" || typeof paymentId !=="string" || !orderId.trim() || !paymentId.trim()){
            return res.status(HTTP_STATUS.BAD_REQUEST).json({
            success:false,
            message:RESPONSE_MESSAGES.INVALID_PAYMENT_METHOD
            })
        }

        const order=await orderService.razorpayPaymentFailure(userId,orderId,paymentId)

        if(!order){
            return res.status(HTTP_STATUS.BAD_REQUEST).json({
                success:false,
                message:RESPONSE_MESSAGES.PAYMENT_FAILURE_NOT_CONFIRMED,
            })
        }

        return res.status(HTTP_STATUS.OK).json({
            success:true,
            message:RESPONSE_MESSAGES.PAYMENT_FAILURE_RECORDED,
            data:order
        })
    }catch(error){
return next(error)
}
}



async function retryOrder(req,res,next){
    try{
        const userId=req.session.userId;
        const {orderId}=req.body;

        if(typeof orderId !== "string" || !orderId.trim()){
            return res.status(HTTP_STATUS.BAD_REQUEST).json({
                success:false,
                message:RESPONSE_MESSAGES.INVALID_ORDER
            })
        }

        const result=await orderService.retryRazorpayOrder(userId,orderId);

        if(!result){
            return res.status(HTTP_STATUS.BAD_REQUEST).json({
                success:false,
                message:RESPONSE_MESSAGES.PAYMENT_RETRY_FAILED
            })
        }

        return res.status(HTTP_STATUS.OK).json({
            success:true,
            message:RESPONSE_MESSAGES.PAYMENT_RETRY_READY,
            data:{
                order:result.updatedOrder,
                razorpayOrder:result.razorpayorder,
                keyId:process.env.RAZORPAY_KEY_ID
            }
        })

    }catch(error){
        return next(error)
    }
}



module.exports={createOrder,verifyPayment,paymentFailure,retryOrder}

