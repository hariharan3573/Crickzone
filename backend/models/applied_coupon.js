const mongoose=require("mongoose");

const appliedCouponSchema=new mongoose.Schema({
    userId:{
        type:mongoose.Schema.Types.ObjectId,
        ref:"user",
        required:true
    },

    couponId:{
        type:mongoose.Schema.Types.ObjectId,
        ref:"coupon",
        required:true
    },
},{
    timestamps:true
})



appliedCouponSchema.index({userId:1,couponId:1},{unique:true});

module.exports=mongoose.model("appliedCoupon",appliedCouponSchema)