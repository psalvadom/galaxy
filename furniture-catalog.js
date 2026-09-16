export const FURNITURE_CATALOG_VERSION=4;

const CATALOG=Object.freeze([
  {id:'round-table-basic',definitionId:'dining.table',kind:'table',name:'MESA REDONDA BÁSICA',category:'MESAS',thumbnail:'round-table',available:true,seatSlots:4,description:'Superficie de comedor. Admite hasta 4 asientos; las sillas son activos separados.'},
  {id:'square-table-basic',definitionId:'dining.table.square',kind:'table',name:'MESA CUADRADA',category:'MESAS',thumbnail:'square-table',available:true,price:6000,seatSlots:4,description:'Mesa compacta cuadrada. Admite hasta 4 asientos; las sillas son activos separados.'},
  {id:'basic-chair',definitionId:'dining.chair.basic',name:'SILLA BÁSICA',category:'ASIENTOS',thumbnail:'chair-basic',available:true,price:500,capacity:1,description:'Asiento individual para mesas de comedor.'},
  {id:'service-bar',definitionId:'dining.bar.basic',kind:'bar',name:'BARRA AUXILIAR',category:'SERVICIO',thumbnail:'bar',available:true,price:8000,seatSlots:4,maxInstalled:1,description:'Barra lineal de servicio. Admite hasta 4 bancos altos; los bancos son activos separados.'},
  {id:'child-highchair',definitionId:'furniture.child-highchair',name:'PERIQUERA INFANTIL',category:'FAMILIAR',thumbnail:'child-seat',available:false,description:'Asiento seguro para parties con bebé.'},
  {id:'adult-high-stool',definitionId:'dining.stool.high',kind:'stool',name:'BANCO ALTO',category:'ASIENTOS',thumbnail:'high-stool',available:true,price:700,capacity:1,description:'Asiento individual alto compatible con barra.'},
  {id:'pickup-shelf',definitionId:'furniture.pickup-shelf',name:'ESTANTE PICKUP',category:'DELIVERY',thumbnail:'pickup',available:false,description:'Punto de entrega para pedidos para llevar y delivery.'}
]);

export function furnitureCatalog(){return CATALOG.map(item=>({...item}))}
export function furnitureCatalogItem(id){return CATALOG.find(item=>item.id===id)??null}
