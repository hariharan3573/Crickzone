const HTTP_STATUS = require("../constants/httpStatus");
const RESPONSE_MESSAGES = require("../constants/responseMessages");
const brandService=require("../services/adminBrandService");
const fs=require("fs/promises");
const path=require("path");
const mongoose = require("mongoose");

async function adminGetBrand(req,res,next){
    try{
        const{search,page=1,limit=3,isActive="all"}=req.query;

        const brandSearch=search?.trim() || "";

        if(brandSearch && !/^[a-zA-Z0-9 ]+$/.test(brandSearch)){
            return res.status(HTTP_STATUS.BAD_REQUEST).json({
                success:false,message:RESPONSE_MESSAGES.SYMBOL_NOT_ALLWOED
            })
        }

        const currentPage=Number(page);

        if(!Number.isInteger(currentPage) || currentPage < 1){
            return res.status(HTTP_STATUS.BAD_REQUEST).json({
                success:false,message:RESPONSE_MESSAGES.INVALID_PAGE_NUMBER
            })
        }

        const itemsPerPage=Number(limit);

        if(!Number.isInteger(itemsPerPage) || itemsPerPage < 1 || itemsPerPage > 20){
            return res.status(HTTP_STATUS.BAD_REQUEST).json({
                success:false,message:RESPONSE_MESSAGES.INVALID_LIMIT
            })
        }

        if(!["all","active","inactive"].includes(isActive)){
            return res.status(HTTP_STATUS.BAD_REQUEST).json({
                success:false,message:RESPONSE_MESSAGES.INVALID_BRAND_STATUS
            })
        }

        const result=await brandService.adminGetBrand({
            search:brandSearch,
            page:currentPage,
            limit:itemsPerPage,
            isActive
        });

        const totalPages=Math.ceil(result.totalBrand/itemsPerPage);

        return res.status(HTTP_STATUS.OK).json({
            success:true,
            brand:result.brand,
            pagination:{
                currentPage,
                itemsPerPage,
                totalBrand:result.totalBrand,
                totalPages
            }
        })

    }catch(error){
        return next(error)
    }
}

async function adminAddBrand(req,res,next){
    try{
        const {name,isActive}=req.body;

        if(typeof name !=="string" || !name.trim()){
            if(req.file?.path){
                await fs.unlink(req.file.path).catch(()=>{})
            }
            return res.status(HTTP_STATUS.BAD_REQUEST).json({
                success:false,message:RESPONSE_MESSAGES.BRAND_NAME_REQUIRED
            })
        }

                                if(!/[\p{L}]/u.test(name)){
                            return res.status(HTTP_STATUS.BAD_REQUEST).json({
                                success:false,
                                message:RESPONSE_MESSAGES.BRAND_INVALID
                            })
                        }

        if(isActive !== "true" && isActive !== "false"){
            if(req.file?.path){
                await fs.unlink(req.file.path).catch(()=>{})
            }
            return res.status(HTTP_STATUS.BAD_REQUEST).json({
                success:false,
                message:RESPONSE_MESSAGES.INVALID_BRAND_STATUS
            })
        }

        if(!req.file){
            return res.status(HTTP_STATUS.BAD_REQUEST).json({
                success:false,
                message:RESPONSE_MESSAGES.BRAND_LOGO_REQIRED
            })
        }

        const brandExists=await brandService.brandNameExists(name)

        if(brandExists){
            if(req.file?.path){
                await fs.unlink(req.file.path).catch(()=>{})
            }
            return res.status(HTTP_STATUS.BAD_REQUEST).json({
                success:false,message:RESPONSE_MESSAGES.BRAND_NAME_ALREADY_EXISTS
            })
        }

        const logo=`/uploads/adminBrands/${req.file.filename}`

        await brandService.adminAddBrand({name:name.trim(),logo,isActive: isActive === "true"})

        return res.status(HTTP_STATUS.CREATED).json({
            success:true,message:RESPONSE_MESSAGES.BRAND_ADDED_SUCCESSFULLY
        })

    }catch(error){
        if(req.file?.path){
            await fs.unlink(req.file.path).catch(()=>{})
        }
        return next(error)
    }
}

async function adminEditBrand(req,res,next){
    try{
        const {id}=req.params;
        const {name}=req.body;

        if(!mongoose.Types.ObjectId.isValid(id)){
            if(req.file?.path){
                await fs.unlink(req.file.path).catch(()=>{})
            }
            return res.status(HTTP_STATUS.BAD_REQUEST).json({
                success:false,message:RESPONSE_MESSAGES.INVALID_ID
            })
        }

        if(typeof name !== "string" || !name.trim()){
            if(req.file?.path){
                await fs.unlink(req.file.path).catch(()=>{})
            }
            return res.status(HTTP_STATUS.BAD_REQUEST).json({
                success:false,message:RESPONSE_MESSAGES.BRAND_NAME_REQUIRED
            })
        }

        const brandExists=await brandService.brandNameExists(name,id)

        if(brandExists){
            if(req.file?.path){
                await fs.unlink(req.file.path).catch(()=>{})
            }
            return res.status(HTTP_STATUS.BAD_REQUEST).json({
                success:false,message:RESPONSE_MESSAGES.BRAND_NAME_ALREADY_EXISTS
            })
        }

        
                                if(!/[\p{L}]/u.test(name)){
                            return res.status(HTTP_STATUS.BAD_REQUEST).json({
                                success:false,
                                message:RESPONSE_MESSAGES.BRAND_INVALID
                            })
                        }

        const updated={name:name.trim()}

        if(req.file){
            updated.logo=`/uploads/adminBrands/${req.file.filename}`
        }

        const result=await brandService.adminEditBrand(id,updated)

        if(!result){
            if(req.file?.path){
                await fs.unlink(req.file.path).catch(()=>{})
            }
            return res.status(HTTP_STATUS.NOT_FOUND).json({
                success:false,message:RESPONSE_MESSAGES.BRAND_NOT_FOUND
            })
        }

        const {previousLogo}=result

        if(req.file && previousLogo && previousLogo.startsWith("/uploads/adminBrands/")){
            const oldLogoPath=path.join(__dirname,"../uploads/adminBrands",path.basename(previousLogo))
            try{
                await fs.unlink(oldLogoPath)
            }catch(error){
                if(error.code !== "ENOENT"){
                    console.log("failed to delete old brand logo",error)
                }
            }
        }

        return res.status(HTTP_STATUS.OK).json({
            success:true,message:RESPONSE_MESSAGES.BRAND_UPDATED
        })

    }catch(error){
        if(req.file?.path){
            await fs.unlink(req.file.path).catch(()=>{});
        }
    return next(error)
    }
}

async function adminDeleteBrand(req,res,next){
    try{
        if(!mongoose.Types.ObjectId.isValid(req.params.id)){
            return res.status(HTTP_STATUS.BAD_REQUEST).json({
                success:false,
                message:RESPONSE_MESSAGES.INVALID_ID
            })
        }

        const brands=await brandService.adminDeleteBrand(req.params.id);

        if(!brands){
            return res.status(HTTP_STATUS.NOT_FOUND).json({
                success:false,message:RESPONSE_MESSAGES.BRAND_NOT_FOUND
            })
        }

        return res.status(HTTP_STATUS.OK).json({
            success:true,message:RESPONSE_MESSAGES.BRAND_DEACTIVED
        })
}catch(error){
    next(error)
}
}

async function adminRestoreBrand(req,res,next){
    try{
        if(!mongoose.Types.ObjectId.isValid(req.params.id)){
            return res.status(HTTP_STATUS.BAD_REQUEST).json({
                success:false,
                message:RESPONSE_MESSAGES.INVALID_ID
            })
        }

        const brands=await brandService.adminRestoreBrand(req.params.id);

        if(!brands){
            return res.status(HTTP_STATUS.NOT_FOUND).json({
                success:false,
                message:RESPONSE_MESSAGES.BRAND_NOT_FOUND
            })
        }

        return res.status(HTTP_STATUS.OK).json({
            success:true,
            message:RESPONSE_MESSAGES.BRAND_RESTORED
        })

    }catch(error){
        next(error)
    }
}

module.exports={adminGetBrand,adminAddBrand,adminEditBrand,adminDeleteBrand,adminRestoreBrand};

