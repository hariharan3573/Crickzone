const mongoose=require("mongoose");

const cartItemSchema=new mongoose.Schema({
    productId:{
        type:mongoose.Schema.Types.ObjectId,
        ref:"product",
        required:true
    },

    variantSku:{
        type:String,
        required:true,
        trim:true
    },

    quantity:{
        type:Number,
        required:true,
        min:1
    }
},{
    _id:false
});

const cartSchema=new mongoose.Schema({
    userId:{
        type:mongoose.Schema.Types.ObjectId,
        ref:"user",
        required:true,
        unique:true
    },

    items:{
        type:[cartItemSchema],
        default:[]
    }
},{
    timestamps:true
});

module.exports=mongoose.model("Cart",cartSchema)