const couponService=require("../services/couponService")
const HTTP_STATUS=require("../constants/httpStatus")

async function getActiveCoupons(req,res,next){
    try{
        const coupons=await couponService.getActiveCoupons()

        return res.status(HTTP_STATUS.OK).json({
            success:true,
            coupons
        })
    }catch(error){
        next(error)
    }
}

module.exports={getActiveCoupons}