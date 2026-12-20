const mongoose=require("mongoose")

const wishlistItemScema=new mongoose.Schema({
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
},{
    _id:false
})

const wishlistSchema= new mongoose.Schema({
    userId:{
        type:mongoose.Schema.Types.ObjectId,
        ref:"user",
        required:true,
        unique:true
    },

    items:{
        type:[wishlistItemScema],
        default:[]
    }
},{
    timestamps:true
})

module.exports=mongoose.model("wishlist",wishlistSchema)