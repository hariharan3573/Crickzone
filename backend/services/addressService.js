const Address = require("../models/Address");
const address=require("../models/Address");

async function getAddresses(userId){
    return await address.find({userId});
}

async function addAddress(userId,data){
    const count=await address.countDocuments({userId});
    if(count>=3){
        throw new Error("maximum 3 addresses allowed");
    }

    if(data.isDefault){
        await address.updateMany({userId},{isDefault:false});
    }
    return await address.create({userId,...data});
}

async function updateAddress(userId,addressId,data){
    const address=await address.findOne({_id:addressId,userId});
    if(!address){
        throw new Error("address not found");
    }

    if(data.isDefault){
        await Address.updateMany({userId},{isDefault:false});
    }

    return updated=await address.findByIdAndUpdate(addressId,data,{new:true});
}

async function deleteAddress(userId,addressId){
    const address=await address.findOne({_id:addressId,userId});
    if(!address){
        throw new Error("address not found");
    }
    await address.findByIdAndDelete(addressId);
    return true;
}

async function setDefaultAddress(){
    const address=await address.findOne({_id:addressId,userId});
    if(!address){
        throw new Error("address not found");
    }

    await address.updateMany({userId},{isDefault:false});

    return updated=await address.findByIdAndUpdate(addressId,{isDefault:true},{new:true});
}

module.exports={getAddresses,updateAddress,addAddress,deleteAddress,setDefaultAddress}