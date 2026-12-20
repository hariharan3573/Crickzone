const mongoose= require("mongoose");
const users = require("./users");

const OtpVerificationSchema=new mongoose.Schema({

    userId:{
        type: mongoose.Schema.Types.ObjectId,
        ref:users,
        required:true
    },

    otp:{
        type:String,
        required:true
    },


    purpose:{
        type:String,
        enum:["signup","forgot_password","email_change"],
        required:true
    },

    createdAt:{
        type:Date,
        required:true
    },

    expiresAt:{
        type:Date,
        required:true,
        index:{
            expires:0
        }
    }

});

module.exports=mongoose.model("OtpVerification",OtpVerificationSchema)