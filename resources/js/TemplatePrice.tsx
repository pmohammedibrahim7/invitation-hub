import './template-price.css';

export default function TemplatePrice({price, listPrice}: {price: string; listPrice?: string | null}) {
    return <span className="template-price">
        {listPrice&&<del className="template-price-list"><span className="template-price-label">List price </span>{listPrice}</del>}
        <strong className="template-price-final"><span className="template-price-label">Final price </span>{price}</strong>
    </span>;
}
