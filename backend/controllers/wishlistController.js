const RESPONSE_MESSAGES = require("../constants/responseMessages");
const mongoose=require("mongoose")
const HTTP_STATUS=require("../constants/httpStatus");
const wishlist = require("../services/wishlistService")

async function getWishlist(req,res,next){
    try{
        const userId=req.session.userId;

        const Wishlist=await wishlist.getWishlist(userId);

        if(!Wishlist){
            return res.status(HTTP_STATUS.NOT_FOUND).json({
                success:false,
                message:RESPONSE_MESSAGES.WISHLIST_NOT_FOUND
            })
        }

        return res.status(HTTP_STATUS.OK).json({
            success:true,
            items:Wishlist.items
        })

    }catch(error){
        return next(error)
    }
}

async function addTOWishlist(req,res,next){
    try{
        const userId=req.session.userId;

        const{productId,variantSku}=req.body;

        if(!mongoose.Types.ObjectId.isValid(productId)){
            return res.status(HTTP_STATUS.BAD_REQUEST).json({
                success:false,
                message:RESPONSE_MESSAGES.INVALID_ID
            })
        }

        if(typeof variantSku !== "string" || !variantSku.trim()){
            return res.status(HTTP_STATUS.BAD_REQUEST).json({
                success:false,
                message:RESPONSE_MESSAGES.REQUIRED_VARIANT
            })
        }

        const result=await wishlist.addToWishlist(productId,variantSku,userId);

        if(!result){
            return res.status(HTTP_STATUS.BAD_REQUEST).json({
                success:false,
                message:RESPONSE_MESSAGES.UNABLE_ADD_WISHLIST
            })
        }

        return res.status(HTTP_STATUS.CREATED).json({
            success:true,
            message:RESPONSE_MESSAGES.PRODUCT_ADDED_WISHLIST,
            items:result
        })
    }catch(error){
        return next(error)
    }
}

async function removeWishlistItem(req,res,next){
    try{
        const userId=req.session.userId;

        const {productId, variantSku}=req.params

        if(!mongoose.Types.ObjectId.isValid(productId)){
            return res.status(HTTP_STATUS.BAD_REQUEST).json({
                success:false,
                message:RESPONSE_MESSAGES.INVALID_PRODUCT_ID
            })
        }

        if(typeof variantSku !=="string" || !variantSku.trim()){
            return res.status(HTTP_STATUS.BAD_REQUEST).json({
                success:false,
                message:RESPONSE_MESSAGES.REQUIRED_VARIANT
            })
        }

        const result=await wishlist.removeWishlistItem(
            userId,
            productId,
            variantSku
        )

        if(!result){
            return res.status(HTTP_STATUS.BAD_REQUEST).json({
                success:false,
                message:RESPONSE_MESSAGES.UNABLE_REMOVE_WISHLIST_ITEM
            })
        }

        return res.status(HTTP_STATUS.OK).json({
            success:true,
            message:RESPONSE_MESSAGES.ITEM_REMOVED_WISHLIST
        })

    }catch(error){
        return next(error)
    }
}

module.exports={getWishlist,addTOWishlist,removeWishlistItem}