// Adding product_access_link field to StoreProduct interface
interface StoreProduct {
    // existing fields...
    product_access_link: string;
}

// Updating the newProduct state
const [newProduct, setNewProduct] = useState<{product_access_link: string, /* other fields */}>({
    product_access_link: '',
    // other initial states...
});

// Modifying the addProduct function to include product_access_link
const addProduct = async () => {
    // existing logic...
    const productData = {
        // other fields...
        product_access_link: newProduct.product_access_link,
    };
    // save productData to database...
};

// Adding an input field for product access link in the Store tab
return (
    <div>
        <input
            type="text"
            value={newProduct.product_access_link}
            onChange={(e) => setNewProduct({...newProduct, product_access_link: e.target.value})}
            placeholder="Product Access Link"
        />
        {/* other input fields... */}
    </div>
);