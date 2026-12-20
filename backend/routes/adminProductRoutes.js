const express=require("express");
const router= express.Router();

const {getAdminProductsController,addAdminproductsController,getAdminProductIdController,editAdminProductController,softDeleteAdminProductController,restoreAdminProductController}=require("../controllers/adminProductController")
const adminAuth=require("../middlewares/adminAuth");
const uploadProductImages = require("../middlewares/adminProductMiddleware");


router.get("/",adminAuth,getAdminProductsController);
router.post("/",adminAuth,uploadProductImages.array("images"),addAdminproductsController)
router.get("/:id",adminAuth,getAdminProductIdController);
router.put("/:id",adminAuth,uploadProductImages.array("images"),editAdminProductController)
router.delete("/:id",adminAuth,softDeleteAdminProductController);
router.patch("/:id/restore",adminAuth,restoreAdminProductController);

module.exports=router;