const Coupon=require("../models/coupon");

async function getActiveCoupons(){

    const today =new Date();

    today.setUTCHours(0,0,0,0)

    const coupons=await Coupon.find({
        status:"active",
        expiryDate:{$gte:today}
    })
    .select("coupon discountValue expiryDate")
    .lean()

    return coupons
    
}

module.exports={getActiveCoupons}
