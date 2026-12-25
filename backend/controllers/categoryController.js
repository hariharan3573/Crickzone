const HTTP_STATUS = require("../constants/httpStatus");
const RESPONSE_MESSAGES = require("../constants/responseMessages");
const categoryService= require("../services/categoryService");
const fs=require("fs/promises");
const mongoose=require("mongoose");
const path = require("path");


async function addCategory(req,res,next){
    try{
        const {name,isListed}=req.body;

        if(typeof name !== "string" || !name.trim()){
            if(req.file?.path){
                await fs.unlink(req.file.path).catch(()=>{});
            }
            return res.status(HTTP_STATUS.BAD_REQUEST).json({success:false,message:RESPONSE_MESSAGES.CATEGORY_NAME_REQUIRED});
        }

                        if(!/[\p{L}]/u.test(name)){
                    return res.status(HTTP_STATUS.BAD_REQUEST).json({
                        success:false,
                        message:RESPONSE_MESSAGES.CATEGORY_INVALID
                    })
                }

        if(isListed !=="true" && isListed !=="false"){
            if(req.file?.path){
                await fs.unlink(req.file.path).catch(()=>{})
            }
            return res.status(HTTP_STATUS.BAD_REQUEST).json({
                success:false,
                message:RESPONSE_MESSAGES.INVALID_CATEGORY_STATUS
            })
        }

        if(!req.file){
            return res.status(HTTP_STATUS.BAD_REQUEST).json({
                success:false,message:RESPONSE_MESSAGES.CATEGORY_IMAGE_REQUIRED
            })
        }

        const categoryExists= await categoryService.categoryNameExists(name)

        if(categoryExists){
            if(req.file?.path){
                await fs.unlink(req.file.path).catch(()=>{})
            }
            return res.status(HTTP_STATUS.BAD_REQUEST).json({success:false,message:RESPONSE_MESSAGES.CATEGORY_NAME_ALREADY_EXISTS});
        }

        const images=`/uploads/adminCategories/${req.file.filename}`

        await categoryService.addCategory({name:name.trim(),images,isListed:isListed==="true"})

        return res.status(HTTP_STATUS.CREATED).json({success:true,message:RESPONSE_MESSAGES.CATEGORY_ADDED_SUCCESSFULLY});

    }catch(error){
        if(req.file?.path){
            await fs.unlink(req.file.path).catch(()=>{});
        }
        return next(error)
    }
}


async function getCategories(req,res,next){
    try{
        const{search,page=1,limit=3,isListed="all"}=req.query;

        const categorySearch=search?.trim() || "";

        if(categorySearch && !/^[a-zA-Z ]+$/.test(categorySearch)){
            return res.status(HTTP_STATUS.BAD_REQUEST).json({success:false,message:RESPONSE_MESSAGES.SYMBOL_NOT_ALLWOED})
        }

        const currentPage=Number(page);

        if(!Number.isInteger(currentPage) || currentPage < 1){
            return res.status(HTTP_STATUS.BAD_REQUEST).json({success:false,message:RESPONSE_MESSAGES.INVALID_PAGE_NUMBER});
        }

        const itemsPerPage= Number(limit);

        if(!Number.isInteger(itemsPerPage) || itemsPerPage < 1 || itemsPerPage > 100){
            return res.status(HTTP_STATUS.BAD_REQUEST).json({success:false,message:RESPONSE_MESSAGES.INVALID_LIMIT});
        }

        if(!["all","listed","unlisted"].includes(isListed)){
    return res.status(HTTP_STATUS.BAD_REQUEST).json({
        success:false,
        message:RESPONSE_MESSAGES.INVALID_CATEGORY_STATUS
    });
}

        const result=await categoryService.getCategories({
            search:categorySearch,
            page:currentPage,
            limit:itemsPerPage,
            isListed
        });

        const totalPages=Math.ceil(result.totalCategories/itemsPerPage);

        return res.status(HTTP_STATUS.OK).json({success:true,categories:result.categories,pagination:{
            currentPage,itemsPerPage,totalCategories:result.totalCategories,totalPages
        }})

    }catch(error){
        return next(error)
    }
}

async function updateCategory(req,res,next){
    try{
        const {id}=req.params;
        const {name}=req.body;

        if(!mongoose.Types.ObjectId.isValid(id)){
            if(req.file?.path){
                await fs.unlink(req.file.path).catch(()=>{});
            }

            return res.status(HTTP_STATUS.BAD_REQUEST).json({success:false,message:RESPONSE_MESSAGES.INVALID_CATEGORY_ID});
        }

        if(typeof name !=="string" || !name.trim()){
            if(req.file?.path){
                await fs.unlink(req.file.path).catch(()=>{});
            }

            return res.status(HTTP_STATUS.BAD_REQUEST).json({success:false,message:RESPONSE_MESSAGES.CATEGORY_NAME_REQUIRED});
        }

        const categoryExists= await categoryService.categoryNameExists(name,id);

        if(categoryExists){
            if(req.file?.path){
                await fs.unlink(req.file.path).catch(()=>{})
            }
            return res.status(HTTP_STATUS.BAD_REQUEST).json({success:false,message:RESPONSE_MESSAGES.CATEGORY_NAME_ALREADY_EXISTS});
        }

                                        if(!/[\p{L}]/u.test(name)){
                    return res.status(HTTP_STATUS.BAD_REQUEST).json({
                        success:false,
                        message:RESPONSE_MESSAGES.CATEGORY_INVALID
                    })
                }


        const updates={name:name.trim()};

        if(req.file){
            updates.images=`/uploads/adminCategories/${req.file.filename}`;
        }

        const result= await categoryService.updateCategory(id,updates);

        if(!result){
            if(req.file?.path){
                await fs.unlink(req.file.path).catch(()=>{});
            }
            return res.status(HTTP_STATUS.NOT_FOUND).json({success:false,message:RESPONSE_MESSAGES.CATEGORY_NOT_FOUND});
        }

        const{previousImage}=result

        if(req.file && previousImage && previousImage.startsWith("/uploads/adminCategories/")){
            const oldImagePath=path.join(__dirname,"../uploads/adminCategories",path.basename(previousImage));
            try{
                await fs.unlink(oldImagePath);
            }catch(error){
                if(error.code !== "ENOENT"){
                    console.log("failed to delete old category image",error);
                }
            }
        }

        return res.status(HTTP_STATUS.OK).json({success:true,message:RESPONSE_MESSAGES.CATEGORY_UPDATED});

    }catch(error){
        if(req.file?.path){
            await fs.unlink(req.file.path).catch(()=>{});
        }
        return next(error)
    }

}

async function softDeleteCategory(req,res,next){
    try{

        if(!mongoose.Types.ObjectId.isValid(req.params.id)){
            return res.status(HTTP_STATUS.BAD_REQUEST).json({success:false,message:RESPONSE_MESSAGES.INVALID_CATEGORY_ID});
        }

        const deletedCategory= await categoryService.softDeleteCategory(req.params.id);

        if(!deletedCategory){
            return res.status(HTTP_STATUS.NOT_FOUND).json({success:false,message:RESPONSE_MESSAGES.CATEGORY_NOT_FOUND});
        }

        return res.status(HTTP_STATUS.OK).json({success:true,message:RESPONSE_MESSAGES.CATEGORY_DELETED});

    }catch(error){
        return next(error)
    }
}

async function adminRestoreCategory(req,res,next){
    try{
        if(!mongoose.Types.ObjectId.isValid(req.params.id)){
            return res.status(HTTP_STATUS.BAD_REQUEST).json({
                success:false,
                message:RESPONSE_MESSAGES.INVALID_ID
            })
        }

        const restoreCategories=await categoryService.adminRestoreCategory(req.params.id);

        if(!restoreCategories){
            return res.status(HTTP_STATUS.BAD_REQUEST).json({
                success:false,
                message:RESPONSE_MESSAGES.CATEGORY_NOT_FOUND
            })
        }

        return res.status(HTTP_STATUS.OK).json({success:true,message:RESPONSE_MESSAGES.CATEGORY_RESTORED})
    }catch(error){
        return next(error)
    }
}

module.exports={addCategory,getCategories,updateCategory,softDeleteCategory,adminRestoreCategory};
