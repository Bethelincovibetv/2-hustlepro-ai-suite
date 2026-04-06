// Updated StoreProduct interface
interface StoreProduct {
    // Other fields...
    product_access_link: string;
}

// State management
const [products, setProducts] = useState<StoreProduct[]>([]);

// Example UI input
<input type='text' value={product_access_link} onChange={(e) => setProductAccessLink(e.target.value)} placeholder='Product Access Link' />

// Render products
{products.map((product) => (
    <div key={product.id}> {/* Assuming product.id exists */} 
        <h2>{product.name}</h2>
        <p>{product.product_access_link}</p>
    </div>
))}
