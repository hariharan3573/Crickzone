const express=require("express")

const router=require("express").Router()

const {getCart,addToCart,updateCartQuantity,removeCartItem}=require("../controllers/cartController")
const authMiddleware=require("../middlewares/authMiddleware");

router.get("/",authMiddleware,getCart);
router.post("/add",authMiddleware,addToCart);
router.patch("/:productId/:variantSku",authMiddleware,updateCartQuantity);
router.delete("/:productId/:variantSku",authMiddleware,removeCartItem);

module.exports=router;