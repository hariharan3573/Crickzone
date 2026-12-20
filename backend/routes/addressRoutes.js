const express=require("express");
const router=express.Router();

const authMiddleware=require("../middlewares/authMiddleware");
const addressController=require("../controllers/addressController");

router.post("/",authMiddleware,addressController.addAddress);
router.put("/:id",authMiddleware,addressController.updateAddress);
router.delete("/:id",authMiddleware,addressController.deleteAddress);
router.put("/:id/default",authMiddleware,addressController.setDefaultAddress);

module.exports=router;