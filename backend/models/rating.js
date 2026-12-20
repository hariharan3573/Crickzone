const mongoose=require("mongoose");

const ratingSchema=new mongoose.Schema({
    productId:{
        type:mongoose.Schema.Types.ObjectId,
        ref:"product",
        required:true
    },
    userId:{
        type:mongoose.Schema.Types.ObjectId,
        ref:"user",
        required:true
    },
    rating:{
        type:Number,
        required:true,
        min:1,
        max:5
    },
    review:{
        type:String,
        trim:true,
        minlength:1,
        maxlength:1000
    }
},{timestamps:true});

ratingSchema.index({productId:1,userId:1},{unique:true});
ratingSchema.index({productId:1},{createAt:-1});

module.exports=mongoose.model("Rating",ratingSchema);
