const mongoose= require("mongoose");

const couponSchema=new mongoose.Schema({
    coupon:{
        type:String,
        required:true,
        unique:true,
        trim:true,
        uppercase:true
    },
    discountValue:{
        type:Number,
        required:true,
        default:3,
        min:3,
        max:3
    },
    expiryDate:{
        type:Date,
        required:true
    },
    usageLimit:{
        type:Number,
        default:null,
        min:1
    },
    status:{
        type:String,
        required:true,
        enum: ["active", "inactive"],
        default:"active"
    }
},{
    timestamps:true
});

module.exports=mongoose.model("coupon",couponSchema)