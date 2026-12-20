const Service=require("../services/adminOrderService");
const HTTP_STATUS=require("../constants/httpStatus");
const RESPONSE_MESSAGES=require("../constants/responseMessages")


async function adminGetOrder(req,res,next){
    try{
        const page=Number(req.query.page || 1);
        const limit=Number(req.query.limit || 4);
        const orderStatus=String(req.query.orderStatus || "all").toLowerCase();
        const paymentMethod=String(req.query.paymentMethod || "all");
        const paymentStatus=String(req.query.paymentStatus || "all");
        const returnStatus=String(req.query.returnStatus || "all").toLowerCase()
        const search=String(req.query.search || "").trim();
        const sortBy=String(req.query.sortBy || "newestOrder");

        if(!Number.isInteger(page) || page < 1 || !Number.isInteger(limit) || limit <1 || limit >10){
            return res.status(HTTP_STATUS.BAD_REQUEST).json({
                success:false,
                message:RESPONSE_MESSAGES.INVALID_PAGINATION
            })
        }

        const allowedStatus=[
            "all",
            "order placed",
            "shipped",
            "out for delivery",
            "delivered",
            "cancelled",
            "partially cancelled",
        ];

        if(!allowedStatus.includes(orderStatus)){
            return res.status(HTTP_STATUS.BAD_REQUEST).json({
                success:false,
                message:RESPONSE_MESSAGES.INVALID_STATUS
            })
        }

        if(!["all","COD","Razorpay"].includes(paymentMethod)){
            return res.status(HTTP_STATUS.BAD_REQUEST).json({
                success:false,
                message:RESPONSE_MESSAGES.INVALID_PAYMENT_METHOD
            })
        }

            if(!["all","pending","paid","failed"].includes(paymentStatus)){
                return res.status(HTTP_STATUS.BAD_REQUEST).json({
                    success:false,
                    message:RESPONSE_MESSAGES.INVALID_PATMENT_STATUS
                })
            }

            if(!["all","requested","approved","rejected","received","completed"].includes(returnStatus)){
                return res.status(HTTP_STATUS.BAD_REQUEST).json({
                    success:false,
                    message:RESPONSE_MESSAGES.INVALID_STATUS
                })
            }

            if(!["newestOrder","oldestOrder","lowPurchase","highPurchase"].includes(sortBy)){
                return res.status(HTTP_STATUS.BAD_REQUEST).json({
                    success:false,
                    message:RESPONSE_MESSAGES.INVALID_SORT_OPTION
                })
            }

            const result=await Service.adminGetOrders(
                page,
                limit,
                orderStatus,
                paymentMethod,
                paymentStatus,
                returnStatus,
                search,
                sortBy
            )

            return res.status(HTTP_STATUS.OK).json({
                success:true,
                data:result.orders,
                pagination:result.pagination
            })

    }catch(error){
        return next(error)
    }
}

async function adminGetOrderDetails(req,res,next){
    try{
        const order=await Service.adminGetOrderDetails(req.params.orderId);

        if(!order){
            return res.status(HTTP_STATUS.NOT_FOUND).json({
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

async function adminUpdateOrderStatus(req,res,next){
    try{
        const {status}=req.body

        if(typeof status !=="string" || !status.trim()){
            return res.status(HTTP_STATUS.BAD_REQUEST).json({
                success:false,
                message:RESPONSE_MESSAGES.INVALID_STATUS
            })
        }

        const data=await Service.adminUpdateOrderStatus(req.params.orderId,status.trim().toLowerCase())

        if(!data){
            return res.status(HTTP_STATUS.BAD_REQUEST).json({
                success:false,
                message:RESPONSE_MESSAGES.ORDER_NOT_FOUND_OR_STATUS_NOT_CHANGED
            })
        }

        return res.status(HTTP_STATUS.OK).json({
            success:true,
            message:RESPONSE_MESSAGES.ORDER_STATUS_UPDATED
        })


    }catch(error){
        return next(error)
    }
}

async function adminUpdateReturnStatus(req,res,next){
    try{
        const {returnStatus}=req.body;
        const {orderId}=req.params

                if(typeof returnStatus !=="string" || !returnStatus.trim()){
            return res.status(HTTP_STATUS.BAD_REQUEST).json({
                success:false,
                message:RESPONSE_MESSAGES.INVALID_STATUS
            })
        }

        const updatedOrder=await Service.adminUpdateReturnStatus(orderId,returnStatus.trim().toLowerCase())

        if(!updatedOrder){
            return res.status(HTTP_STATUS.BAD_REQUEST).json({
                success:false,
                message:RESPONSE_MESSAGES.FAILED_RETURN
            })
        }

        return res.status(HTTP_STATUS.OK).json({
            success:true,
            message:RESPONSE_MESSAGES.RETURN_SUCCESSFULLY
        })
    }catch(error){
        return next(error)
    }
}

module.exports={adminGetOrder,adminGetOrderDetails,adminUpdateOrderStatus,adminUpdateReturnStatus}