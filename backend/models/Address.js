const mongoose=require("mongoose");

const addressSchema=new mongoose.Schema({

    userId:{
        type:mongoose.Schema.Types.ObjectId,
        ref:"User",
        required:true
    },

    fullName:{
        type:String,
        required:true,
        trim:true
    },

    phone:{
        type:String,
        required:true,
        trim:true
    },

    addressLine1:{
        type:String,
        required:true,
        trim:true
    },

    addressLine2:{
        type:String,
        trim:true,
        default:""
    },

    city:{
        type:String,
        required:true,
        trim:true
    },

    state:{
        type:String,
        required:true,
        trim:true
    },

    pincode:{
        type:String,
        required:true,
        trim:true
    },

    landmark:{
        type:String,
        trim:true,
        default:""
    },

    addressType:{
        type:String,
        enum:["home","office","other"],
        default:"home"
    },

    isDefault:{
        type:Boolean,
        default:false
    }
},

{
    timestamps:true
});

module.exports=mongoose.model("Address",addressSchema)
