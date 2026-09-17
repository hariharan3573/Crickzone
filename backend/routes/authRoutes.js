const express=require("express");
const router= express.Router()

const {signup,verifyOtp,resendOtp,forgotpassword,resetpassword,login,logout}=require("../controllers/authController")
const {signupvalidation, loginvalidation}=require("../middlewares/validation");

router.post("/signup",signupvalidation,signup)
router.post("/verify-otp",verifyOtp)
router.post("/resend-otp",resendOtp)
router.post("/forgot-password",forgotpassword)
router.post("/reset-password",resetpassword)
router.post("/login",loginvalidation,login)
router.post("/logout",logout)

module.exports=router

