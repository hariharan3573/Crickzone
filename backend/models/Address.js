const mongoose=require("mongoose");

const addressSchema=new mongoose.Schema({

    userId:{
        type:mongoose.Schema.Types.ObjectId,
        ref:"User",
        require:true
    },

    fullName:{
        type:String,
        require:true,
        trim:true
    },

    phone:{
        type:String,
        require:true,
        trim:true
    },

    addressLine1:{
        type:String,
        require:true,
        trim:true
    },

    addressLine2:{
        type:String,
        trim:true,
        dafault:""
    },

    city:{
        type:String,
        require:true,
        trim:true
    },

    state:{
        type:String,
        require:true,
        trim:true
    },

    pincode:{
        type:String,
        require:true,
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
        default:home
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
