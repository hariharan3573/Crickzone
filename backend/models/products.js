const mongoose=require("mongoose");

const variantSchema= new mongoose.Schema({
    variantSku:{
        type:String,
        required:true,
        trim:true
    },

    weight:{
        type:String,
        trim:true
    },

    size:{
        type:String,
        trim:true
    },

    grade:{
        type:Number
    },

    color:{
        type:String,
        trim:true
    },

    type:{
        type:String,
        trim:true
    },

    price:{
        type:Number,
        required:true,
        min:0
    },

    stock:{
        type:Number,
        required:true,
        min:0
    },
},

{
    _id:false
}

)

const productSchema= new mongoose.Schema({
    name:{
        type:String,
        required:true,
        trim:true
    },

    description:{
        type:String,
        required:true,
        trim:true
    },

    categoryId:{
        type:mongoose.Schema.Types.ObjectId,
        ref:"Category",
        required:true
    },

    brandId:{
        type:mongoose.Schema.Types.ObjectId,
        ref:"Brand",
        required:false
    },

    formatId:{
        type:mongoose.Schema.Types.ObjectId,
        ref:"Format",
        required:false
    },

    images:{
        type:[String],
        required:true
    },

    features:{
        type:[String],
        default:[]
    },

    isPopular:{
        type:Boolean,
        default:false
    },

    warranty:{
        type:String,
        trim:true
    },

    isListed:{
        type:Boolean,
        default:true
    },

    variants:{
        type:[variantSchema],
        required:true,
        validate:{
            validator:function(varients){
                return varients.length>0;
            },
            message:"At least one varient is required"
        }
    }
},

{
    timestamps:true
}
)

module.exports=mongoose.model("product",productSchema);