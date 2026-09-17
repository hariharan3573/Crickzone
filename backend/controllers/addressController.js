const addressService=require("../services/addressService");

async function getAddresses(req,res,next){
    try{
        const {userId}=req.session;

        const addresses=await addressService.getAddresses(userId);

        res.status(200).json({success:true,addresses});

    }catch(error){
        next(error);
    }
}

async function addAddress(req,res,next){
    try{
        const {userId}=req.session;
        const data=req.body;

        const address=await addressService.addAddress(userId,data);

        res.status(201).json({success:true,message:"address added successfully",address});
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

        res.status(200).json({success:true,message:"address update successfully",address});
    }catch(error){
        next(error);
    }
}

async function deleteAddress(req,res,next){
    try{
        const {userId}=req.session.userId;
        const addressId=req.params.id;

        await addressService.deleteAddress(userId,addressId);

        res.status(200).json({success:true,message:"address deleted successfully"});
    }catch(error){
        next(error)
    }
}

async function setDefaultAddress(req,res,next){
    try{
        const {userId}=req.session;
        const addressId=req.params.id;

        const address=await addressService.setDefaultAddress(userId,addressId);

        res.status(200).json({success:true,message:"default address updated successfully",address});
    }catch(error){
        next(error);
    }
}

module.exports={getAddresses,addAddress,updateAddress,deleteAddress,setDefaultAddress}