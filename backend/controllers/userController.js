const HTTP_STATUS = require("../constants/httpStatus");
const userService=require("../services/userService");
const RESPONSE_MESSAGES = require("../constants/responseMessages");

async function getProfile(req,res){

    const user=await userService.getProfile(req.session.userId);

    res.status(HTTP_STATUS.OK).json({success:true,user:user})
}


async function updateProfile(req,res){

    const {name}=req.body;

    const user=await userService.updateProfile(req.session.userId,name)

    res.status(HTTP_STATUS.OK).json({success:true,message:RESPONSE_MESSAGES.PROFILE_NAME_UPDATED,name:user.name})
}

async function emailChange(req,res){

    const{newEmail}=req.body;

    await userService.emailChange(req.session.userId,newEmail,req.session);

    res.status(HTTP_STATUS.OK).json({success:true,message:RESPONSE_MESSAGES.OTP_SENT})
}

async function verifyEmailChange(req,res){

    const {otp}=req.body;

    const user=await userService.verifyEmailChange(req.session.userId,otp,req.session);

    res.status(HTTP_STATUS.OK).json({success:true,message:RESPONSE_MESSAGES.EMAIL_CHANGED,email:user.email})
}

async function changepassword(req,res){

    const {currentpassword,newpassword,confirmNewpassword}=req.body;

    await userService.changepassword(req.session.userId,currentpassword,newpassword,confirmNewpassword);

    res.status(HTTP_STATUS.OK).json({success:true,message:RESPONSE_MESSAGES.PASSWORD_CHANGED})
}

async function updateProfileImage(req,res){
    const user=await userService.updateProfileImage(req.session.userId,req.file);

    res.status(HTTP_STATUS.OK).json({success:true,message:RESPONSE_MESSAGES.PROFILE_IMAGE_UPDATED,profileImage:user.profileImage});
}

async function deleteProfileImage(req,res){
    const user=await userService.deleteProfileImageFromProfile(req.session.userId);

    res.status(HTTP_STATUS.OK).json({success:true,message:RESPONSE_MESSAGES.PROFILE_IMAGE_DELETED,profileImage:user.profileImage})
}

module.exports={getProfile,updateProfile,emailChange,verifyEmailChange,changepassword,updateProfileImage,deleteProfileImage};