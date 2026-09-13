export const INVENTORY_PREP_SHADOW_VERSION=1;

const n=(value,fallback=0)=>Number.isFinite(Number(value))?Number(value):fallback;
const whole=value=>Math.max(0,Math.round(n(value)));
const money=value=>Math.round((n(value)+Number.EPSILON)*100)/100;

export function deriveInventoryPrepShadow(input={}){
  const ingredientCost=Math.max(0,n(input.ingredientCostPerPortion));
  const serviceCost=Math.max(0,n(input.serviceVariableCostPerSale));
  const prepMade=whole(input.prepMade);
  const prepStock=Math.min(prepMade,whole(input.prepStock));
  const orders=whole(input.orders);
  const sales=Math.min(orders,whole(input.sales));
  const preparedConsumed=Math.min(orders,Math.max(0,prepMade-prepStock));
  const scratchOrders=Math.max(0,orders-preparedConsumed);
  const ingredientCommitted=money((prepMade+scratchOrders)*ingredientCost);
  const inventoryValue=money(prepStock*ingredientCost);
  const ingredientConsumed=money((preparedConsumed+scratchOrders)*ingredientCost);
  const serviceVariable=money(sales*serviceCost);
  const cashCommittedTotal=money(ingredientCommitted+serviceVariable);
  const recognizedExpense=money(ingredientConsumed+serviceVariable);
  const legacyVariableAtSales=money(sales*(ingredientCost+serviceCost));
  const workingCapitalDeltaVsLegacy=money(cashCommittedTotal-legacyVariableAtSales);
  const closeReconciles=orders===sales&&recognizedExpense===legacyVariableAtSales;
  return {version:INVENTORY_PREP_SHADOW_VERSION,authority:'legacy_variable_cost',altersCash:false,ingredientCostPerPortion:ingredientCost,serviceVariableCostPerSale:serviceCost,prepMade,prepStock,preparedConsumed,scratchOrders,orders,sales,ingredientCommitted,inventoryValue,ingredientConsumed,serviceVariable,cashCommittedTotal,recognizedExpense,legacyVariableAtSales,workingCapitalDeltaVsLegacy,unresolvedLeftoverValue:inventoryValue,closeReconciles};
}
