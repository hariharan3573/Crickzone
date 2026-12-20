
const HTTP_STATUS = require("../constants/httpStatus");
const address=require("../models/Address");

async function getAddresses(userId){
    return await address.find({userId});
}

async function addAddress(userId,data){
    const count=await address.countDocuments({userId});
    if(count>=3){
        const error=new Error("maximum 3 addresses allowed");
        error.statusCode=HTTP_STATUS.UNPROCESSABLE_ENTITY;
        throw error;
    }

    if(data.isDefault){
        await address.updateMany({userId},{isDefault:false});
    }
    return await address.create({userId,...data});
}

async function updateAddress(userId,addressId,data){
    const existingAddress=await address.findOne({_id:addressId,userId});
    if(!existingAddress){
        const error=new Error("address not found");
        error.statusCode=HTTP_STATUS.NOT_FOUND;
        throw error;
    }

    if(data.isDefault){
        await address.updateMany({userId},{isDefault:false});
    }

    return await address.findOneAndUpdate({_id:addressId,userId},data,{returnDocument: "after"});
}

async function deleteAddress(userId,addressId){
    const existingAddress=await address.findOne({_id:addressId,userId});
    if(!existingAddress){
        const error= new Error("address not found");
        error.statusCode=HTTP_STATUS.NOT_FOUND;
        throw error;
    }
    await address.findByIdAndDelete({_id:addressId,userId});
    return true;
}

async function setDefaultAddress(userId,addressId){
    const existingAddress=await address.findOne({_id:addressId,userId});
    if(!existingAddress){
        const error=new Error("address not found");
        error.statusCode=HTTP_STATUS.NOT_FOUND;
        throw error;
    }

    await address.updateMany({userId},{isDefault:false});

    return await address.findOneAndUpdate({_id:addressId,userId},{isDefault:true},{returnDocument: "after"});
}

module.exports={getAddresses,updateAddress,addAddress,deleteAddress,setDefaultAddress}