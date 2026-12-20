const express=require("express")
const router=express.Router();

const authMiddleware=require("../middlewares/authMiddleware");
const paymentController=require("../controllers/paymentController");

router.post("/create-order",authMiddleware,paymentController.createOrder);
router.post("/verify",authMiddleware,paymentController.verifyPayment);
router.post("/retry",authMiddleware,paymentController.retryOrder)
router.post("/failure",authMiddleware,paymentController.paymentFailure)

module.exports=router