# lot.sh <w> <h> <stations> <échelle> <préfixe> <pages…> : plusieurs pages, trois à la fois
W=$1;H=$2;ST=$3;SC=$4;PX=$5;shift 5
rm -rf out/$PX;mkdir -p out/$PX
printf '%s\n' "$@" | xargs -P 3 -I{} sh -c 'n=$(echo "{}"|tr "/" "_");d=out/'$PX'/_$n;timeout 230 node page.mjs ../site-v6/dist "/{}/?apercu-theme=x" $d '$W' '$H' '$ST' '$SC' 1 > $d.log 2>&1;for f in $d/*.jpg;do mv $f out/'$PX'/$n-$(basename $f);done;rmdir $d'
grep -h "PAGE\|\[monde\]" out/$PX/*.log | sort | uniq -c | head
