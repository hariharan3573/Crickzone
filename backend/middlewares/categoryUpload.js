const multer= require("multer");
const path=require("path");
const crypto=require("crypto");
const RESPONSE_MESSAGES=require("../constants/responseMessages");

const storage=multer.diskStorage({
    destination:function(req,file,cb){
        cb(null,path.join(__dirname,"../uploads/adminCategories"))
    },

    filename:function(req,file,cb){
        const extension=path.extname(file.originalname).toLowerCase();
        const filename= `${crypto.randomUUID()}${extension}`;
        cb(null,filename)
    }
});

const fileFilter=function(req,file,cb){
    const allowedTypes=["image/jpeg","image/png","image/webp"];

    if(!allowedTypes.includes(file.mimetype)){
        return cb(new Error(RESPONSE_MESSAGES.ALLOWED_IMAGES));
    }
    cb(null,true);
}

const uploadCategoryImage= multer({
    storage,fileFilter,limits:{fileSize:5*1024*1024}
});

module.exports= uploadCategoryImage;