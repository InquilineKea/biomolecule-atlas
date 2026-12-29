export const finite=x=>typeof x==='number'&&Number.isFinite(x);
export function chooseVisible(selected,rows){return rows.includes(selected)?selected:rows[0]??null}
export function compareMeans(means,sds,i,j){
 const a=means[i],b=means[j],sa=sds[i],sb=sds[j],valid=finite(a)&&finite(b)&&a>=0&&b>0;
 const rsd=(m,s)=>finite(m)&&m>0&&finite(s)&&s>=0?100*s/m:null;
 const o={a,b,sa,sb,ratio:valid?a/b:null,rsdA:rsd(a,sa),rsdB:rsd(b,sb),lowDenominator:finite(b)&&b>=0&&b<=1,same:i===j,sensitivity:null};
 if(!valid)return o;
 if(i===j){o.sensitivity={low:1,high:1};return o}
 if(!finite(sa)||!finite(sb)||sa<0||sb<0)return o;
 o.sensitivity={low:Math.max(0,a-sa)/(b+sb),high:b-sb>0?(a+sa)/(b-sb):null};
 return o;
}
export const MSI={MS1:'Level 1 · identified against authentic reference',MS2:'Level 2 · putatively annotated compound',MS3:'Level 3 · putatively characterized class',MS4:'Level 4 · unknown feature'};
