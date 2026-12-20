const mongoose=require("mongoose");

const formatSchema= new mongoose.Schema({
    name:{
        type:String,
        required:true,
        trim:true
    },
    icon:{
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

formatSchema.index(
    {name:1},
    {unique:true,collation:{locale:"en",strength:2}}
)

module.exports=mongoose.model("Format",formatSchema);