const express=require("express");
const router=express.Router();

const authMiddleware=require("../middlewares/authMiddleware");
const orderController=require("../controllers/orderController");

router.post("/place-cod",authMiddleware,orderController.placeCodOrder);
router.get("/my-order",authMiddleware,orderController.getMyOrder)
router.get("/:orderId",authMiddleware,orderController.getOrderDetails)
router.put("/:orderId/cancel",authMiddleware,orderController.cancelOrder)
router.post("/:orderId/return",authMiddleware,orderController.requestOrderReturn)
router.get("/:orderId/invoice",authMiddleware,orderController.getInvoiceOrder)

module.exports=router