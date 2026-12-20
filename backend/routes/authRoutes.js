const express=require("express");
const router= express.Router()

const {signup,verifyOtp,resendOtp,forgotpassword,resetpassword,login,googleLogin,facebookLogin,logout}=require("../controllers/authController")
const {signupvalidation, loginvalidation,otpPurposeValidation}=require("../middlewares/validation");

router.post("/signup",signupvalidation,signup)
router.post("/verify-otp",otpPurposeValidation,verifyOtp)
router.post("/resend-otp",otpPurposeValidation,resendOtp)
router.post("/forgot-password",forgotpassword)
router.post("/reset-password",resetpassword)
router.post("/login",loginvalidation,login)
router.post("/google",googleLogin)
router.post("/facebook", facebookLogin);
router.post("/logout",logout)


module.exports=router

