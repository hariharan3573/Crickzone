const HTTP_STATUS = require("../constants/httpStatus");
const RESPONSE_MESSAGES = require("../constants/responseMessages");
const authservice=require("../services/authService")
const googleService = require("../services/googleService");
const facebookService = require("../services/facebookService");

async function signup(req,res){
    const {name,email,password}=req.body;

    const result= await authservice.signup(name,email,password)

    res.status(HTTP_STATUS.CREATED).json({
        success:true,
        message:RESPONSE_MESSAGES.OTP_SENT,
        expiresAt: result.expiresAt
    })
}

async function login(req,res){
    const {email,password}=req.body;

    const user= await authservice.login(email,password,req.session)

    res.status(HTTP_STATUS.OK).json({
        success:true,
        message:RESPONSE_MESSAGES.LOGIN_SUCCESS
    })
}

async function googleLogin(req,res,next){
    try{
        const {token}=req.body;

        const user=await googleService.googleLogin(token,req.session);

        res.status(HTTP_STATUS.OK).json({success:true,message:RESPONSE_MESSAGES.LOGIN_SUCCESS});
    }catch(error){
        next(error)
    }
}

async function facebookLogin(req, res, next) {

    try {

        const { token } = req.body;

        await facebookService.facebookLogin(
            token,
            req.session
        );

        res.status(HTTP_STATUS.OK).json({
            success: true,
            message: RESPONSE_MESSAGES.LOGIN_SUCCESS
        });

    } catch (error) {
        next(error);
    }
}

async function verifyOtp(req,res){
    const {email,otp,purpose}=req.body;

    await authservice.verifyOtp(email,otp,purpose,req.session);

    if (purpose === "signup") {
        return res.status(HTTP_STATUS.OK).json({
            success: true,
            message: RESPONSE_MESSAGES.SIGNUP_SUCCESS
        });
    }

    if (purpose === "forgot_password") {
        return res.status(HTTP_STATUS.OK).json({
            success: true,
            message:RESPONSE_MESSAGES.OTP_VERIFIED
        });
    }
}

async function resendOtp(req,res){

    const {email,purpose}=req.body;

    const result =await authservice.resendOtp(email,purpose);

    res.status(HTTP_STATUS.OK).json({success:true,message:RESPONSE_MESSAGES.OTP_SENT,expiresAt:result.expiresAt});
}

async function forgotpassword(req,res){

    const {email}=req.body;

    const result=await authservice.forgotpassword(email)

    res.status(HTTP_STATUS.OK).json({success:true,message:RESPONSE_MESSAGES.OTP_SENT,expiresAt: result.expiresAt});
}

async function resetpassword(req,res){

    const {newpassword, confirmNewpassword}=req.body;

    await authservice.resetpassword(newpassword,confirmNewpassword,req.session)

    res.status(HTTP_STATUS.OK).json({success:true,message:RESPONSE_MESSAGES.PASSWORD_UPDATED});
};


async function logout(req,res){
    req.session.destroy((err)=>{
        if(err){
            return res.status(HTTP_STATUS.INTERNAL_SERVER_ERROR).json({sucess:false,message:RESPONSE_MESSAGES.LOGOUT_FAILED});
        }

        res.clearCookie("connect.sid");

        res.status(HTTP_STATUS.OK).json({success:true,message:RESPONSE_MESSAGES.LOGOUT_SUCCESS});
    })
}

module.exports={signup,login,googleLogin,facebookLogin,verifyOtp,resendOtp,forgotpassword,resetpassword,logout};