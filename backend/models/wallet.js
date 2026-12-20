const mongoose =require("mongoose");

const walletSchema= new mongoose.Schema({
    userId:{
        type:mongoose.Schema.Types.ObjectId,
        ref:"user",
        required:true,
        unique:true
    },
    walletBalance:{
        type:Number,
        required:true,
        default:0,
        min:0
    },
    refundedOrderId:{
        type:[{
            type:mongoose.Schema.Types.ObjectId,
            ref:"order"
        }],
        default:[]
    }
},{
    timestamps:true
})

module.exports=mongoose.model("wallet",walletSchema)