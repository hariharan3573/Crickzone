const { default: mongoose } = require("mongoose");
const HTTP_STATUS = require("../constants/httpStatus");
const RESPONSE_MESSAGES = require("../constants/responseMessages");
const format = require("../models/format");
const formatService=require("../services/adminFormatService");
const fs = require("fs/promises");
const path = require("path");


async function adminGetFormat(req,res,next){
    try{
        const {search,page=1,limit=5,isActive="all"}=req.query;

        const formatSearch=search?.trim() || "";

        if(formatSearch && !/^[a-zA-Z0-9 ]+$/.test(formatSearch)){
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

        if(!Number.isInteger(itemsPerPage) || itemsPerPage < 1 || itemsPerPage > 100){
            return res.status(HTTP_STATUS.BAD_REQUEST).json({
                success:false,message:RESPONSE_MESSAGES.INVALID_LIMIT
            })
        }

        if(!["all","active","inactive"].includes(isActive)){
            return res.status(HTTP_STATUS.BAD_REQUEST).json({
                success:false,message:RESPONSE_MESSAGES.INVALID_FORMAT_STATUS
            })
        }

        const result=await formatService.adminGetFormat({
            search:formatSearch,
            page:currentPage,
            limit:itemsPerPage,
            isActive
        })

        const totalPages=Math.ceil(result.totalformat/itemsPerPage)

        return res.status(HTTP_STATUS.OK).json({
            success:true,
            format:result.formats,
            pagination:{
                currentPage,
                itemsPerPage,
                totalformat:result.totalformat,
                totalPages
            }
        })
    }catch(error){
        next(error)
    }
}

async function adminAddFormat(req,res,next){
    try{
        const {name,isActive}=req.body;

        if(typeof name !== "string" || !name.trim()){
            if(req.file?.path){
                await fs.unlink(req.file.path).catch(()=>{})
            }
            return res.status(HTTP_STATUS.BAD_REQUEST).json({
                success:false,message:RESPONSE_MESSAGES.FORMAT_NAME_REQUIRED
            })
        }

            if(isActive !== "true" && isActive !== "false"){
                if(req.file?.path){
                    await fs.unlink(req.file.path).catch(()=>{});
                }
                return res.status(HTTP_STATUS.BAD_REQUEST).json({
                    success:false,
                    message:RESPONSE_MESSAGES.INVALID_FORMAT_STATUS
                })
            }

            if(!req.file){
                return res.status(HTTP_STATUS.BAD_REQUEST).json({
                    success:false,message:RESPONSE_MESSAGES.FORMAT_ICON_REQUIRED
                })
            }

            const formatExists= await formatService.formatNameExists(name)

            if(formatExists){
                if(req.file?.path){
                    await fs.unlink(req.file.path).catch(()=>{})
                }
                return res.status(HTTP_STATUS.BAD_REQUEST).json({
                    success:false,message:RESPONSE_MESSAGES.FORMAT_NAME_ALREADY_EXISTS
                })
            }

            const icon=`/uploads/adminFormats/${req.file.filename}`

            await formatService.adminAddFormat({name:name.trim(),icon,isActive:isActive === "true"})

            return res.status(HTTP_STATUS.CREATED).json({
                success:true,message:RESPONSE_MESSAGES.FORMAT_ADDED_SUCCESSFULLY
            })
    }catch(error){
        if(req.file?.path){
            await fs.unlink(req.file.path).catch(()=>{});
        }
        return next(error)
    }
}

async function adminEditFormat(req,res,next){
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

        if(typeof name !=="string" || !name.trim()){
            if(req.file?.path){
                await fs.unlink(req.file.path).catch(()=>{})
            }
            return res.status(HTTP_STATUS.BAD_REQUEST).json({
                success:false,message:RESPONSE_MESSAGES.FORMAT_NAME_REQUIRED
            })
        }

        const formatExists=await formatService.formatNameExists(name,id)

        if(formatExists){
            if(req.file?.path){
                await fs.unlink(req.file.path).catch(()=>{})
            }
            return res.status(HTTP_STATUS.BAD_REQUEST).json({
                success:false,message:RESPONSE_MESSAGES.FORMAT_NAME_ALREADY_EXISTS
            })
        }

        const updates={name:name.trim()}

        if(req.file){
            updates.icon=`/uploads/adminFormats/${req.file.filename}`
        }

        const result= await formatService.adminEditFormat(id,updates)

        if(!result){
            if(req.file?.path){
                await fs.unlink(req.file.path).catch(()=>{})
            }
            return res.status(HTTP_STATUS.NOT_FOUND).json({
                success:false,message:RESPONSE_MESSAGES.FORMAT_NOT_FOUND
            })
        }

        const {previousIcon}=result

        if(req.file && previousIcon && previousIcon.startsWith("/uploads/adminFormats/")){
            const oldIconPath=path.join(__dirname,"../uploads/adminFormats",path.basename(previousIcon))
            try{
                await fs.unlink(oldIconPath)
            }catch(error){
                if(error.code !== "ENOENT"){
                    console.log("failed to delete old format icon",error)
                }
            }
        }

        return res.status(HTTP_STATUS.OK).json({
            success:true,message:RESPONSE_MESSAGES.FORMAT_UPDATED
        })
    }catch(error){
        if(req.file?.path){
            await fs.unlink(req.file.path).catch(()=>{});
        }
        return next(error)
    }
}

async function adminDeleteFormat(req,res,next){
    try{
        if(!mongoose.Types.ObjectId.isValid(req.params.id)){
            return res.status(HTTP_STATUS.BAD_REQUEST).json({
                success:false,message:RESPONSE_MESSAGES.INVALID_ID
            })
        }

        const format=await formatService.adminDeleteFormat(req.params.id);

        if(!format){
            return res.status(404).json({success:false,message:RESPONSE_MESSAGES.FORMAT_NOT_FOUND});
        }

        return res.status(200).json({success:true,message:RESPONSE_MESSAGES.FORMAT_DEACTIVED})
}catch(error){
    next(error)
}
}

async function adminRestoreFormat(req,res,next){
    try{
        if(!mongoose.Types.ObjectId.isValid(req.params.id)){
            return res.status(HTTP_STATUS.BAD_REQUEST).json({
                success:false,message:RESPONSE_MESSAGES.INVALID_ID
            })
        }

        const format= await formatService.adminRestoreFormat(req.params.id);

        if(!format){
            return res.status(HTTP_STATUS.NOT_FOUND).json({
                success:false,
                message:RESPONSE_MESSAGES.FORMAT_NOT_FOUND
            })
        }
        return res.status(HTTP_STATUS.OK).json({
            success:true,
            message:RESPONSE_MESSAGES.FORMAT_RESTORED
        })
    }catch(error){
        next(error)
    }
}

module.exports={adminGetFormat,adminAddFormat,adminEditFormat,adminDeleteFormat,adminRestoreFormat};
