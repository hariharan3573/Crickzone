const RESPONSE_MESSAGES = {

    // Common
    SERVER_ERROR: "Internal server error",
    INVALID_REQUEST: "Invalid request",

    // Signup
    SIGNUP_SUCCESS: "Signup successful",
    EMAIL_ALREADY_EXISTS: "Email already exists",

    // OTP
    OTP_SENT: "OTP sent successfully",
    OTP_VERIFIED: "OTP verified successfully",
    INVALID_OTP: "Invalid OTP",
    OTP_EXPIRED: "OTP has expired",
    INVALID_OTP_PURPOSE: "Invalid OTP purpose",

    // Login
    LOGIN_SUCCESS: "Login successful",
    INVALID_CREDENTIALS: "Invalid email or password",
    USER_BLOCKED: "Your account has been blocked",

    // Authentication / Authorization
    UNAUTHORIZED: "Please login to continue",
    FORBIDDEN: "Access denied",

    // Password
    PASSWORD_UPDATED: "Password updated successfully",
    PASSWORD_CHANGED: "Password changed successfully",
    INVALID_PASSWORD: "Password must contain at least 6 characters, one uppercase letter, one lowercase letter, one number, and one special character",
    CURRENT_PASSWORD_INCORRECT: "Current password is incorrect",
    PASSWORDS_NOT_MATCH: "the newpassword not match confirmNewpassword",
    SAME_PASSWORD: "New password must be different from current password",

    // Logout
    LOGOUT_FAILED: "Logout failed",
    LOGOUT_SUCCESS: "Logout successful",

    // Address
    ADDRESS_UPDATED: "Address updated successfully",
    ADDRESS_DELETED: "Address deleted successfully",
    DEFAULT_ADDRESS_UPDATED: "Default address updated successfully",

    // Profile
    PROFILE_NAME_UPDATED: "Name updated successfully",
    PROFILE_IMAGE_UPDATED: "Profile image updated successfully",
    PROFILE_IMAGE_DELETED: "Profile image deleted successfully",
    PROFILE_IMAGE_REQUIRED:"profile image required",
    ALLOWED_IMAGES:"only JPG, PNG and WEBP images allowed",
    PROFILE_IMAGE_TOO_LARGE:"Profile image must be 5 MB or smaller",

    // Email Change
    EMAIL_CHANGE_OTP_SENT: "OTP sent successfully",
    EMAIL_CHANGED: "Email changed successfully",

    // Routing
    ROUTE_NOT_FOUND: "Route not found",

    // Validation
    NAME_REQUIRED: "Name is required",
    EMAIL_REQUIRED: "Email is required",
    PASSWORD_REQUIRED: "Password is required",
    INVALID_EMAIL: "Please enter a valid email",

    // ADMIN
    ADMIN_NOT_FOUND: "Admin not found",
    INVALID_STATUS:"Invalid customer status",
    INVALID_FILTER:"Invalid customer filter",
    INVALID_ID:"Invalid customer ID",
    INVALID_BOOLEAN:"isBlocked must be true or false",
    CUSTOMER_NOT_FOUND:"Customer not found",
    CATEGORY_NAME_REQUIRED:"Category name is required",
    CATEGORY_IMAGE_REQUIRED:"Category image is required",
    CATEGORY_NAME_ALREADY_EXISTS:"Category name already exists",
    INVALID_CATEGORY_DATA:"Invalid category data",
    SYMBOL_NOT_ALLWOED:"Special symbols are not allowed in search",
    CATEGORY_ADDED_SUCCESSFULLY:"category added successfully",
    INVALID_CATEGORY_LISTED:"Invalid category listing status",
    CATEGORY_NOT_FOUND: "Category not found",
    CATEGORY_UPDATED:"Category updated successfully",
    CATEGORY_DELETED:"Category deleted successfully",
    INVALID_CATEGORY_STATUS:"Invalid category status",
    SEARCH_NOT_STRING:"Search must be a string",
    PRODUCT_DETAILS_REQUIRED:"Please provide all required product details",
    PRODUCT_NAME_REQUIRED:"Product name is required",
    PRODUCT_DESCRIPTION_REQUIRED:"Product description is required",
    SELECT_CATEGORY:"Please select a category",
    SELECT_BRAND:"Please select a brand",
    SELECT_FROAMT:"Please select a format",
    REQUIRED_PRODUCT_IMAGES:"Please upload at least one product image",
    REQUIRED_VARIANT:"Please add at least one product variant",
    SKU_REQUIRED:"sku is required",
    PRICE_REQUIRED:"price is required",
    PRICE_NOT_VALID_NUMBER:"price must be a valid number",
    STOCK_REQUIRED:"stock is required",
    STOCK_NOT_VALID_NUMBER:"Stock must be a valid number",
    GRADE_REQUIRED:"grade is required",
    GRADE_NEED_VALID_NUMBER:"Grade must be a valid number",
    INVALID_PRICE:"invalid price",
    SKU_MUST_DIFFERENT:"Variant SKUs must be unique within the product",
    PRODUCT_ADDED:"Product added successfully",
    INVALID_PRODUCT_ID:"invalid product Id",
    PRODUCT_NOT_FOUND:"product not found",
    PRODUCT_UNLISTED:"product unListed successfully",
    PRODUCT_RESTORED:"product restored successfully",
    PRODUCT_IMAGES_WANT_LEAST:"product image want alteast 3",
    INVALID_BRAND_STATUS:"invalid brand status",
    INVALID_FORMAT_STATUS:"invalid format status",
    FORMAT_NAME_REQUIRED:"format name required",
    FORMAT_NAME_ALREADY_EXISTS:"format name already exists",
    FORMAT_ICON_REQUIRED:"format icon required",
    FORMAT_ADDED_SUCCESSFULLY:"format added successfully",
    INVALID_FORMAT_DATA:"invalid format data",
    FORMAT_NOT_FOUND:"format not found",
    FORMAT_UPDATED:"format updated",
    FORMAT_DEACTIVED:"format deactived successfully",
    FORMAT_RESTORED:"format restored successfully", 
    BRAND_NAME_REQUIRED:"brand name required",
    BRAND_LOGO_REQIRED:"foramt logo required",
    BRAND_NAME_ALREADY_EXISTS:"brand name already exists",
    BRAND_ADDED_SUCCESSFULLY:"brand added successfully",
    BRAND_NOT_FOUND:"brand not found",
    BRAND_UPDATED:"brand updated",
    BRAND_DEACTIVED:"brand deactived",
    BRAND_RESTORED:"brand restored",
    CATEGORY_RESTORED:"category restored successfully",
    INVALID_IMAGES:"Invalid existing images data",
    PRODUCT_ALREADY_EXISTS:"A product with this name already exists",
    PRODUCT_INVALID:"Product name must contain at least one letter",
    DESCRIPTION_INVALID:"description name must contain at least one letter",
    CATEGORY_INVALID:"category name must contain at least one letter",
    BRAND_INVALID:"brand name must contain at least one letter",
    FULL_NAME_REQUIRED:"Full name is required",
    ENTER_VALID_NUMBER:"Enter a valid 10-digit phone number",
    ADDRESS_LINE1_REQUIRED:"Address line 1 is required",
    CITY_REQUIRED:"City is required",
    STATE_REQUIRED:"State is required",
    ENTER_VALID_PINNUMBER:"Enter a valid 6-digit pincode",
    INVALID_ADDRESS_TYPE:"Invalid address type",
    NAME_INVALID:"name is invalid",
    ADDRESS_LINE1_INVALID:"address line 1 is invalid",
    CITY_INVALID:"city is invalid",

    //CUSTOMER

    INVALID_CATEGORY_ID:"Invalid category ID",
    INVALID_BRAND_ID:"Invalid brand ID",
    INVALID_FORMAT_ID:"Invalid format ID",
    INVALID_STOCK_STATUS:"Invalid stock status",
    INVALID_SORT_OPTION:"Invalid sort option",
    INVALID_PAGE_NUMBER:"Invalid page number",
    INVALID_LIMIT:"Invalid limit",
    INVALID_PAGE_NUMBER:"Invalid page number",
    INVALID_MINIMUM_PRICE:"Invalid minimum price",
    INVALID_MAXMUM_PRICE:"Invalid maximum price",
    MIMIMUM_PRICE_TOO_HIGH:"Minimum price cannot be greater than maximum price",
    INVALID_RATING:"invalid rating",
    FEEDBACK_SAVED:"feedback saved",
    RATING_ALREADY_UPDATED:"You have already rated this product",
    REVIEW_NEED:"review is needed",
    REVIEW_LIMIT_EXCEED:"Review cannot exceed 1000 characters",
    ADDRESS_REQUIRED:"address required",
    INVALID_ORDER:"Unable to place order. Check your address, cart, and product availability",
    ORDER_PLACED:"order placed successfully",
    ORDER_NOT_FOUND:"order not found",
    ORDER_CANCEL:"Order cancelled successfully",
    INVALID_PAGINATION:"Invalid pagination values",
    INVALID_PAYMENT_METHOD:"Invalid payment method",
    INVALID_PATMENT_STATUS:"Invalid payment status",
    ORDER_STATUS_UPDATED:"Order status updated successfully",
    NO_TRANSCATIONS:"no transactions details",
    TRANSACTION_NOT_FOUND:"transaction not found",
    ORDER_PLACED_RAZORPAY:"Razorpay order created successfully",
    PAYMENT_VERIFICATION_FAILED:"Payment verification failed",
    PAYMENT_VERIFIED:"Payment verification failed",
    PAYMENT_RETRY_READY: "Ready to retry payment",
PAYMENT_RETRY_FAILED: "Unable to retry payment for this order",
PAYMENT_FAILURE_RECORDED: "Payment failure recorded",
PAYMENT_FAILURE_NOT_CONFIRMED: "Payment failure could not be confirmed",
FAILED_RETURN:"Unable to request return",
RETURN_SUCCESSFULLY:"Return request submitted successfully",
ORDER_NOT_FOUND_OR_STATUS_NOT_CHANGED:"Order not found or its status cannot be changed",


    //CART

    CART_NOT_FOUND:"cart not found",
    UNABLE_ADD_CART:"unable to add product to cart",
    PRODUCT_ADDED_CART:"item added to cart",
    UNABLE_UPDATE_CART_QUANTITY:"unable to update cart quantity",
    CART_QUANTITY_UPDATED:"cart quantity updated",
    UNABLE_REMOVE_CART_ITEM:"unable to remove cart item",
    ITEMS_REMOVED_CART:"items removed form cart",
    QUANTITY_POSITIVE_INTEGER:"quantity must be a positive interger",

    //WISHLIST

WISHLIST_NOT_FOUND: "Wishlist not found",
UNABLE_ADD_WISHLIST: "Unable to add item to wishlist",
PRODUCT_ADDED_WISHLIST: "Item added to wishlist",
UNABLE_REMOVE_WISHLIST_ITEM: "Unable to remove item from wishlist",
ITEM_REMOVED_WISHLIST: "Item removed from wishlist"


};

module.exports = RESPONSE_MESSAGES;