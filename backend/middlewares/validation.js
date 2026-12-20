const HTTP_STATUS = require("../constants/httpStatus");

function signupvalidation(req,res,next){
    let {name,email,password}=req.body;

    if(typeof name!=="string" || name.trim()==""){
        return res.status(HTTP_STATUS.BAD_REQUEST).json({success:false,message:RESPONSE_MESSAGES.NAME_REQUIRED});
    }

    if(typeof email!=="string"|| email.trim()==""){
        return res.status(HTTP_STATUS.BAD_REQUEST).json({success:false,message:RESPONSE_MESSAGES.EMAIL_REQUIRED});
    }

    if(typeof password!=="string" || password.trim()==""){
        return res.status(HTTP_STATUS.BAD_REQUEST).json({success:false,message:RESPONSE_MESSAGES.PASSWORD_REQUIRED});
    }

    const emailRegax=/^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    if(!emailRegax.test(email)){
        return res.status(HTTP_STATUS.BAD_REQUEST).json({success:false,message:RESPONSE_MESSAGES.INVALID_EMAIL});
    }

    const passwordRegax=/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&]).{6,}$/;

    if(!passwordRegax.test(password)){
        return res.status(HTTP_STATUS.BAD_REQUEST).json({success:false,message:RESPONSE_MESSAGES.INVALID_PASSWORD})
    }

    next()
}

function loginvalidation(req,res,next){

    let {email,password}=req.body;

    if(typeof email!=="string" || email.trim()==""){
        return res.status(HTTP_STATUS.BAD_REQUEST).json({success:false,message:RESPONSE_MESSAGES.EMAIL_REQUIRED});
    }

    if(typeof password!=="string" || password.trim()==""){
        return res.status(HTTP_STATUS.BAD_REQUEST).json({success:false,message:RESPONSE_MESSAGES.PASSWORD_REQUIRED});
    }

    const emailRegax=/^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    if(!emailRegax.test(email)){
        return res.status(HTTP_STATUS.BAD_REQUEST).json({success:false,message:RESPONSE_MESSAGES.INVALID_EMAIL});
    }

    next()
}


function otpPurposeValidation(req,res,next){
    const {purpose}=req.body;

    const allowedPurposes=["signup","forgot_password","email_change"];

    if(!allowedPurposes.includes(purpose)){
        return res.status(HTTP_STATUS.BAD_REQUEST).json({success:false,message:"Invalid otp purpose"});
    }

    next();
}



module.exports={signupvalidation,loginvalidation,otpPurposeValidation};