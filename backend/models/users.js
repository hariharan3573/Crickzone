const { default: mongoose } = require("mongoose");

const userschema=new mongoose.Schema({
    name:{
        type:String,
        require:true,
        trim:true
    },

    email:{
        type:String,
        require:true,
        trim:true,
        unique:true
    },

    password:{
        type:String,
        require:true,
        trim:true
    },

    role:{
        type:String,
        require:true,
        default:"user"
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