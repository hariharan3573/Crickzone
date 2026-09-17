const express=require("express");
const router=express.Router();

const authMiddleware=require("../middlewares/authMiddleware");
const {getProfile, updateProfile, emailChange, verifyEmailChange,changepassword}=require("../controllers/userController");

router.get("/me",authMiddleware,getProfile);
router.patch("/me",authMiddleware,updateProfile)
router.post("/me/email",authMiddleware,emailChange)
router.patch("/me/email/verify",authMiddleware,verifyEmailChange)
router.patch("/me/password",authMiddleware,changepassword);

module.exports=router;