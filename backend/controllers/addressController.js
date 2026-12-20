const HTTP_STATUS = require("../constants/httpStatus");
const addressService=require("../services/addressService");
const RESPONSE_MESSAGES = require("../constants/responseMessages");

async function getAddresses(req,res,next){
    try{
        const {userId}=req.session;

        const addresses=await addressService.getAddresses(userId);

        res.status(HTTP_STATUS.OK).json({success:true,addresses});

    }catch(error){
        next(error);
    }
}

async function addAddress(req,res,next){
    try{
        const {userId}=req.session;
        const data=req.body;

        const address=await addressService.addAddress(userId,data);

        res.status(HTTP_STATUS.CREATED).json({success:true,message:RESPONSE_MESSAGES.ADDRESS_UPDATED,address});
    }catch(error){
        next(error)
    }
}

async function updateAddress(req,res,next){
    try{
        const {userId}=req.session;
        const addressId=req.params.id;
        const data=req.body;

        const address=await addressService.updateAddress(userId,addressId,data);

        res.status(HTTP_STATUS.OK).json({success:true,message:RESPONSE_MESSAGES.ADDRESS_UPDATED,address});
    }catch(error){
        next(error);
    }
}

async function deleteAddress(req,res,next){
    try{
        const {userId}=req.session;
        const addressId=req.params.id;

        await addressService.deleteAddress(userId,addressId);

        res.status(HTTP_STATUS.OK).json({success:true,message:RESPONSE_MESSAGES.ADDRESS_DELETED});
    }catch(error){
        next(error)
    }
}

async function setDefaultAddress(req,res,next){
    try{
        const {userId}=req.session;
        const addressId=req.params.id;

        const address=await addressService.setDefaultAddress(userId,addressId);

        res.status(HTTP_STATUS.OK).json({success:true,message:RESPONSE_MESSAGES.DEFAULT_ADDRESS_UPDATED,address});
    }catch(error){
        next(error);
    }
}

module.exports={getAddresses,addAddress,updateAddress,deleteAddress,setDefaultAddress}