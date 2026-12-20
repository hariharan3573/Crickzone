const mongoose= require("mongoose");

const brandSchema = new mongoose.Schema({
    name:{
        type:String,
        required:true,
        trim:true
    },
    logo:{
        type:String,
        trim:true
    },
    isActive:{
        type:Boolean,
        default:true
    },
    isDeleted:{
        type:Boolean,
        default:false
    },
    deletedAt:{
        type:Date,
        default:null
    }

},{
    timestamps:true
})

brandSchema.index({name:1},{unique:true,collation:{locale:"en",strength:2}})


module.exports=mongoose.model("Brand",brandSchema);