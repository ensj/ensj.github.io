import { useEffect, useRef, useState } from 'preact/hooks'
import { max } from 'd3-array'
import { axisBottom, axisLeft } from 'd3-axis'
import { scaleBand, scaleLinear } from 'd3-scale'
import { select } from 'd3-selection'

type FreqUnit = 'day' | 'week' | 'month' | 'year' | 'one-time'

interface Product {
  id: number
  name: string
  price: number
  freq: number
  freqUnit: FreqUnit
}

const data = [
  [1980, 8949000], [1985, 10979000], [1990, 9303000], [1991, 8185000], [1992, 8213000], [1993, 8518000],
  [1994, 8991000], [1995, 8620000], [1996, 8479000], [1997, 8217000], [1998, 8085000], [1999, 8638000],
  [2000, 8778000], [2001, 8352000], [2002, 8042000], [2003, 7556000], [2004, 7483000], [2005, 7660000],
  [2006, 7762000], [2007, 7562000], [2008, 6769000], [2009, 5402000], [2010, 5636000], [2011, 6093000],
  [2012, 7245000], [2013, 7586000], [2014, 7708000], [2015, 7517000], [2016, 6873000], [2017, 6081000],
] as const

const width = 500, height = 500
const margin = { top: 20, right: 30, bottom: 30, left: 70 }

function Chart() {
  const ref = useRef<SVGSVGElement>(null)

  useEffect(() => {
    const svg = select(ref.current)
    svg.selectAll('*').remove()

    const x = scaleBand<number>()
      .domain(data.map((d) => d[0]))
      .range([margin.left, width - margin.right])
      .padding(0.1)
    const y = scaleLinear()
      .domain([0, max(data, (d) => d[1]) as number])
      .range([height - margin.bottom, margin.top])

    svg
      .append('g')
      .attr('fill', 'var(--coral)')
      .selectAll('rect')
      .data(data)
      .join('rect')
      .attr('x', (d) => x(d[0]) as number)
      .attr('width', x.bandwidth())
      .attr('y', (d) => y(d[1]))
      .attr('height', (d) => y(0) - y(d[1]))

    const every5 = x.domain().filter((v) => v % 5 === 0)
    svg
      .append('g')
      .attr('transform', `translate(0,${height - margin.bottom})`)
      .call(axisBottom(x).tickValues(every5).tickSizeOuter(0))
    svg.append('g').attr('transform', `translate(${margin.left},0)`).call(axisLeft(y).ticks(5, 's'))
    svg.selectAll('text').attr('fill', 'currentColor')
  }, [])

  return (
    <svg ref={ref} class="chart" viewBox={`0 0 ${width} ${height}`} role="img" aria-label="Bar chart of yearly sales, 1980 to 2017" />
  )
}

export default function PriceChart() {
  const [products, setProducts] = useState<Product[]>([])
  const update = (id: number, patch: Partial<Product>) =>
    setProducts((cur) => cur.map((p) => (p.id === id ? { ...p, ...patch } : p)))

  return (
    <div class="prices">
      <Chart />
      {products.map((p, i) => (
        <div class="product">
          <span class="idx">{i}</span>
          <label>
            Product name
            <input type="text" value={p.name} onInput={(e) => update(p.id, { name: e.currentTarget.value })} />
          </label>
          <label>
            Product price
            <input type="number" value={p.price} onInput={(e) => update(p.id, { price: parseInt(e.currentTarget.value) })} />
          </label>
          <label>
            Every
            <input type="number" value={p.freq} onInput={(e) => update(p.id, { freq: parseInt(e.currentTarget.value) })} />
          </label>
          <select aria-label="Unit" value={p.freqUnit} onChange={(e) => update(p.id, { freqUnit: e.currentTarget.value as FreqUnit })}>
            {(['day', 'week', 'month', 'year', 'one-time'] as const).map((u) => (
              <option value={u}>{u === 'one-time' ? 'one time' : u}</option>
            ))}
          </select>
        </div>
      ))}
      <button
        type="button"
        class="g-btn"
        onClick={() => setProducts([...products, { id: products.length, name: '', price: 0, freq: 0, freqUnit: 'day' }])}
      >
        +
      </button>
    </div>
  )
}
