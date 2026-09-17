const authservice=require("../services/authService")

async function signup(req,res){
    const {name,email,password}=req.body;

    const user= await authservice.signup(name,email,password)

    res.status(201).json({
        success:true,
        message:"otp sent to email"
    })
}

async function login(req,res){
    const {email,password}=req.body;

    const user= await authservice.login(email,password,req.session)

    res.status(201).json({
        success:true,
        message:"login successfully"
    })
}

async function verifyOtp(req,res){
    const {email,otp,purpose}=req.body;

    await authservice.verifyOtp(email,otp,purpose,req.session);

    if (purpose === "signup") {
        return res.status(200).json({
            success: true,
            message: "Account is created successfully"
        });
    }

    if (purpose === "forgot_password") {
        return res.status(200).json({
            success: true,
            message: "OTP verified successfully"
        });
    }
}

async function resendOtp(req,res){

    const {email,purpose}=req.body;

    await authservice.resendOtp(email,purpose);

    res.status(200).json({success:true,message:"new otp sent to email"});
}

async function forgotpassword(req,res){

    const {email}=req.body;

    await authservice.forgotpassword(email)

    res.status(200).json({success:true,message:"otp sent to email"});
}

async function resetpassword(req,res){

    const {newpassword, confirmNewpassword}=req.body;

    await authservice.resetpassword(newpassword,confirmNewpassword,req.session)

    res.status(200).json({success:true,message:"password updated successfully"});
};


async function logout(req,res){
    req.session.destroy((err)=>{
        if(err){
            return res.status(500).json({sucess:false,message:"logout failed"});
        }

        res.status(200).json({success:true,message:"logout successfully"});
    })
}

module.exports={signup,login,verifyOtp,resendOtp,forgotpassword,resetpassword,logout};