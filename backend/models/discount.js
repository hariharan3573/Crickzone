const mongoose= require("mongoose");

const discountSchema=new mongoose.Schema({
    productDiscountPercentage:{
        type:Number,
        required:true,
        default:3,
        min:0,
        max:100
    }
},{
    timestamps:true
})

module.exports=mongoose.model("discount",discountSchema);


