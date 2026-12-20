const Discount=require("../models/discount")

async function getProductDiscountPercentage (){
    const discount=await Discount.findOne()
    .select("productDiscountPercentage")
    .lean();

    return discount.productDiscountPercentage
}

module.exports={getProductDiscountPercentage}