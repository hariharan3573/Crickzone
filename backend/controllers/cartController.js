const { default: mongoose } = require("mongoose");
const HTTP_STATUS = require("../constants/httpStatus");
const RESPONSE_MESSAGES = require("../constants/responseMessages");
const Cart=require("../services/cartService");

async function getCart(req,res,next){
    try{
        const userId=req.session.userId;

        const cart=await Cart.getCart(userId)

        if(!cart){
            return res.status(HTTP_STATUS.NOT_FOUND).json({
                success:false,
                message:RESPONSE_MESSAGES.CART_NOT_FOUND
            })
        }

        return res.status(HTTP_STATUS.OK).json({
            success:true,
            userId,
            items:cart.items,
            subtotal:cart.subTotal,
            shipping:cart.shipping,
            total:cart.total
        })

    }catch(error){
        next(error)
    }
}

async function addToCart(req,res,next){
    try{
        const userId=req.session.userId;

        const {productId,variantSku,quantity}=req.body;

        if(!Number.isInteger(quantity) || quantity < 1){
            return res.status(HTTP_STATUS.BAD_REQUEST).json({
                success:false,
                message:RESPONSE_MESSAGES.QUANTITY_POSITIVE_INTEGER
            })
        }

        if(!mongoose.Types.ObjectId.isValid(productId)){
            return res.status(HTTP_STATUS.BAD_REQUEST).json({
                success:false,
                message:RESPONSE_MESSAGES.INVALID_PRODUCT_ID
            })
        }

        const result=await Cart.addToCart(
            productId,
            variantSku,
            quantity,
            userId
        );

        if(!result){
            return res.status(HTTP_STATUS.BAD_REQUEST).json({
                success:false,
                message:RESPONSE_MESSAGES.UNABLE_ADD_CART
            })
        }

        return res.status(HTTP_STATUS.CREATED).json({
            success:true,
            message:RESPONSE_MESSAGES.PRODUCT_ADDED_CART,
            items:result
        })

    }catch(error){
        next(error)
    }
}

async function updateCartQuantity(req,res,next){
    try{
        const userId=req.session.userId;

        const {productId,variantSku}=req.params;
        const  {quantity}=req.body;

        if(!Number.isInteger(quantity) || quantity < 1){
            return res.status(HTTP_STATUS.BAD_REQUEST).json({
                success:false,
                message:RESPONSE_MESSAGES.QUANTITY_POSITIVE_INTEGER
            })
        }

        if(!mongoose.Types.ObjectId.isValid(productId)){
            return res.status(HTTP_STATUS.BAD_REQUEST).json({
                success:false,
                message:RESPONSE_MESSAGES.INVALID_PRODUCT_ID
            })
        }

        const result=await Cart.updateCartQuantity(
            userId,
            productId,
            variantSku,
            quantity
        );

        if(!result){
            return res.status(HTTP_STATUS.BAD_REQUEST).json({
                success:false,
                message:RESPONSE_MESSAGES.UNABLE_UPDATE_CART_QUANTITY
            })
        }

        return res.status(HTTP_STATUS.CREATED).json({
            success:true,
            message:RESPONSE_MESSAGES.CART_QUANTITY_UPDATED,
            items:result
        });
    }catch(error){
        next(error)
    }
}

async  function removeCartItem(req,res,next){
    try{
        const userId=req.session.userId;

        const {productId,variantSku}=req.params;

        if(!mongoose.Types.ObjectId.isValid(productId)){
                return res.status(HTTP_STATUS.BAD_REQUEST).json({
                    success:false,
                    message:RESPONSE_MESSAGES.INVALID_PRODUCT_ID
                })
        }

        const result=await Cart.removeCartItem(
            userId,
            productId,
            variantSku
        )

        if(!result){
            return res.status(HTTP_STATUS.BAD_REQUEST).json({
                success:false,
                message:RESPONSE_MESSAGES.UNABLE_REMOVE_CART_ITEM
            })
        }

        return res.status(HTTP_STATUS.OK).json({
            success:true,
            message:RESPONSE_MESSAGES.ITEMS_REMOVED_CART
        })
    }catch(error){
        next(error)
    }
}

module.exports={getCart,addToCart,updateCartQuantity,removeCartItem}