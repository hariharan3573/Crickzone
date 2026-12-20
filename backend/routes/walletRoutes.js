const express=require("express");
const router=express.Router();

const authMiddleware=require("../middlewares/authMiddleware");
const walletController=require("../controllers/walletController");

router.get("/",authMiddleware,walletController.getMyWallet);

module.exports=router;

