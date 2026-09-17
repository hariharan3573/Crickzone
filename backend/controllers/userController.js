const userService=require("../services/userService");

async function getProfile(req,res){

    const user=await userService.getProfile(req.session.userId);

    res.status(200).json({success:true,user:user})
}


async function updateProfile(req,res){

    const {name}=req.body;

    const user=await userService.updateProfile(req.session.userId,name)

    res.status(200).json({success:true,message:"name is updated successfully",name:user.name})
}

async function emailChange(req,res){

    const{newEmail}=req.body;

    await userService.emailChange(req.session.userId,newEmail,req.session);

    res.status(200).json({success:true,message:"otp sent successfully"})
}

async function verifyEmailChange(req,res){

    const {otp}=req.body;

    const user=await userService.verifyEmailChange(req.session.userId,otp,req.session);

    res.status(200).json({success:true,message:"email is changed successfully",email:user.email})
}

async function changepassword(req,res){

    const {currentpassword,newpassword,confirmNewpassword}=req.body;

    await userService.changepassword(req.session.userId,currentpassword,newpassword,confirmNewpassword);

    res.status(200).json({success:true,message:"password changed successfully"})
}

module.exports={getProfile,updateProfile,emailChange,verifyEmailChange,changepassword};