const multer= require("multer");
const path= require("path");
const crypto= require("crypto");
const fs=require("fs");
const RESPONSE_MESSAGES = require("../constants/responseMessages");

const uploadPath=path.join(__dirname,"../uploads/adminProducts");

fs.mkdirSync(uploadPath,{recursive:true});

const storage=multer.diskStorage({
    destination:function(req,file,cb){
        cb(null,uploadPath);
    },

    filename:function(req,file,cb){
        const extention=path.extname(file.originalname).toLowerCase();
        const filename= `${crypto.randomUUID()}${extention}`;
        cb(null,filename)
    }
})

const fileFilter=function (req,file, cb){
    const allwoedTypes=["image/jpeg","image/png","image/webp"];

    if(!allwoedTypes.includes(file.mimetype)){
        return cb(new Error(RESPONSE_MESSAGES.ALLOWED_IMAGES));
    }
    cb(null,true)
}

const uploadProductImages=multer({storage,fileFilter,limits:{fileSize:5*1024*1024}});

module.exports=uploadProductImages;