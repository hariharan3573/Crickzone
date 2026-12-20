const { default: mongoose } = require("mongoose");

const userschema=new mongoose.Schema({
    name:{
        type:String,
        required:true,
        trim:true
    },

    email:{
        type:String,
        required:true,
        trim:true,
        unique:true
    },

    password:{
        type:String,
        default:null,
        trim:true
    },

    googleId:{
        type:String,
        unique:true,
        sparse:true
    },
   
    facebookId:{
        type:String,
        unique:true,
        sparse:true
    },

    role:{
        type:String,
        required:true,
        default:"user"
    },

    profileImage:{
        type:String,
        default:null
    },

    isVerified:{
        type:Boolean,
        default:false
    },

    isBlocked:{
        type:Boolean,
        default:false
    }
},

    {
        timestamps:true
    }
    
);

module.exports=mongoose.model("user",userschema);