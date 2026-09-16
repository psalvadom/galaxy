export const FURNITURE_CATALOG_VERSION=1;

const CATALOG=Object.freeze([
  {id:'round-table-basic',definitionId:'dining.table',name:'MESA REDONDA BÁSICA',category:'MESAS',thumbnail:'round-table',available:true,capacity:4,description:'Mesa de comedor para hasta 4 personas.'},
  {id:'square-table-basic',definitionId:'dining.table.square',name:'MESA CUADRADA',category:'MESAS',thumbnail:'square-table',available:false,capacity:4,description:'Alternativa compacta para comedores modulares.'},
  {id:'service-bar',definitionId:'furniture.service-bar',name:'BARRA AUXILIAR',category:'SERVICIO',thumbnail:'bar',available:false,description:'Superficie de apoyo para servicio y despacho.'},
  {id:'child-highchair',definitionId:'furniture.child-highchair',name:'PERIQUERA INFANTIL',category:'FAMILIAR',thumbnail:'child-seat',available:false,description:'Asiento seguro para parties con bebé.'},
  {id:'adult-high-stool',definitionId:'furniture.adult-high-stool',name:'BANCO ALTO',category:'ASIENTOS',thumbnail:'high-stool',available:false,description:'Asiento alto para barra o comedor.'},
  {id:'pickup-shelf',definitionId:'furniture.pickup-shelf',name:'ESTANTE PICKUP',category:'DELIVERY',thumbnail:'pickup',available:false,description:'Punto de entrega para pedidos para llevar y delivery.'}
]);

export function furnitureCatalog(){return CATALOG.map(item=>({...item}))}
export function furnitureCatalogItem(id){return CATALOG.find(item=>item.id===id)??null}
